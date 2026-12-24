package com.thrivestride.app

import android.Manifest
import android.content.ClipData
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.common.Barcode
import android.graphics.Bitmap
import android.util.Base64
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.*
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.metadata.DataOrigin
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.records.BodyFatRecord
import androidx.health.connect.client.records.HeightRecord
import androidx.health.connect.client.records.LeanBodyMassRecord
import androidx.health.connect.client.records.BodyWaterMassRecord
import androidx.health.connect.client.records.BoneMassRecord
import androidx.health.connect.client.records.BasalMetabolicRateRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.lifecycle.lifecycleScope
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import org.json.JSONArray
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class MainActivity : ComponentActivity() {
    private val origin = "https://appassets.androidplatform.net"
    private val mealVisionUrl = "https://fuel-forward-meal-vision.harrisj1122.workers.dev/analyze"
    private val isTestBuild: Boolean
        get() = (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0
    private val appLink: String
        get() = if (isTestBuild) "https://jkharris27.github.io/Nutrition-App/test-install.html" else "https://jkharris27.github.io/Nutrition-App/install.html"
    private val shareAppName: String
        get() = if (isTestBuild) "Fuel Forward Test" else "Fuel Forward"
    private val stepsPermission = HealthPermission.getReadPermission(StepsRecord::class)
    private val weightPermission = HealthPermission.getReadPermission(WeightRecord::class)
    private val fatPermission = HealthPermission.getReadPermission(BodyFatRecord::class)
    private val permissions = setOf(stepsPermission, weightPermission, fatPermission,
        HealthPermission.getReadPermission(HeightRecord::class),
        HealthPermission.getReadPermission(LeanBodyMassRecord::class),
        HealthPermission.getReadPermission(BodyWaterMassRecord::class),
        HealthPermission.getReadPermission(BoneMassRecord::class),
        HealthPermission.getReadPermission(BasalMetabolicRateRecord::class))
    private var reply: JavaScriptReplyProxy? = null
    private var healthRead: kotlinx.coroutines.Job? = null
    private var askingHealth = false
    private lateinit var web: WebView
    private val widgetQueue = ArrayDeque<String>()
    private var widgetReady = false
    private var widgetBusy = false
    private var widgetReturn = false

    private fun acceptWidgetIntent(incoming: Intent?) {
        val kind = FuelForwardWidget.takeAction(this, incoming) ?: return
        widgetQueue.addLast(kind)
        widgetReturn = kind !in setOf("snack", "condiment", "scan")
    }

    // Only consume explicitly shared content grants. No storage permission or file paths.
    private val scaleShares = ArrayDeque<Intent>()
    private var readingShares = false

    private fun acceptScaleShare(incoming: Intent?) {
        if (incoming == null || incoming.action !in setOf(Intent.ACTION_SEND, Intent.ACTION_SEND_MULTIPLE)) return
        scaleShares.addLast(incoming)
        dispatchScaleShares()
    }

    @Suppress("DEPRECATION")
    private fun dispatchScaleShares() {
        if (!widgetReady || readingShares || scaleShares.isEmpty() || web.url != "$origin/assets/index.html") return
        readingShares = true
        lifecycleScope.launch {
            try {
                while (scaleShares.isNotEmpty() && widgetReady) {
                    val item = scaleShares.removeFirst()
                    try {
                        val uris = linkedSetOf<Uri>()
                        val clips = item.clipData
                        if (clips != null) for (i in 0 until clips.itemCount) clips.getItemAt(i).uri?.let { uris.add(it) }
                        if (item.action == Intent.ACTION_SEND_MULTIPLE) {
                            item.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris.addAll(it) }
                        } else item.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris.add(it) }
                        if (uris.isEmpty()) {
                            val text = (item.getCharSequenceExtra(Intent.EXTRA_TEXT)
                                ?: clips?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.text)?.toString().orEmpty()
                            require(text.isNotBlank() && text.length <= 500000)
                            deliverScaleShare("text/plain", text.toByteArray())
                        } else {
                            require(uris.size <= 20)
                            var remaining = 32 * 1024 * 1024
                            for (uri in uris) {
                                try {
                                    require(uri.scheme == "content" && !uri.authority.isNullOrBlank())
                                    require(checkUriPermission(uri, android.os.Process.myPid(), android.os.Process.myUid(),
                                        Intent.FLAG_GRANT_READ_URI_PERMISSION) == android.content.pm.PackageManager.PERMISSION_GRANTED)
                                    val (mime, bytes) = withContext(Dispatchers.IO) {
                                        val type = contentResolver.getType(uri) ?: item.type.orEmpty()
                                        val image = type.startsWith("image/") && type != "image/svg+xml"
                                        val limit = minOf(remaining, if (image) 12000000 else 5000000)
                                        val output = java.io.ByteArrayOutputStream()
                                        requireNotNull(contentResolver.openInputStream(uri)).use { stream ->
                                            val buf = ByteArray(32768)
                                            while (true) {
                                                val count = stream.read(buf)
                                                if (count < 0) break
                                                require(output.size() + count <= limit)
                                                output.write(buf, 0, count)
                                            }
                                        }
                                        require(output.size() > 0)
                                        val data = output.toByteArray()
                                        if (!image) require(!data.take(512).contains(0.toByte()))
                                        (if (image) type else "text/plain") to data
                                    }
                                    remaining -= bytes.size
                                    deliverScaleShare(mime, bytes)
                                } catch (_: Exception) {
                                    Toast.makeText(this@MainActivity, "Cannot read shared file. Try a smaller image or UTF-8 CSV.", Toast.LENGTH_LONG).show()
                                }
                            }
                        }
                    } catch (_: Exception) {
                        Toast.makeText(this@MainActivity, "Share measurement text or up to 20 scale files.", Toast.LENGTH_LONG).show()
                    }
                }
            } finally { readingShares = false }
        }
    }

    private suspend fun deliverScaleShare(mime: String, bytes: ByteArray) {
        val message = withContext(Dispatchers.Default) {
            JSONObject().put("type", "scaleShare").put("mime", mime)
                .put("data", Base64.encodeToString(bytes, Base64.NO_WRAP)).toString()
        }
        if (widgetReady && web.url == "$origin/assets/index.html") {
            web.postWebMessage(android.webkit.WebMessage(message), Uri.parse(origin))
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        acceptScaleShare(intent)
        widgetReturn = false
        acceptWidgetIntent(intent)
        dispatchWidgetAction()
    }

    private var foreground=false
    private val checkQuickMeals: () -> Unit = {
        if (widgetReady && !isDestroyed && !isFinishing && web.url == "$origin/assets/index.html") {
            val events = QuickMeals.pending(this)
            // Background partner jobs own shared taps until the UI resumes.
            if (events.length() > 0 && (foreground || (0 until events.length()).none {
                    events.getJSONObject(it).has("partner")
                })) {
                web.evaluateJavascript("window.ffImportMeals && window.ffImportMeals(" + events + ")", null)
            }
        }
    }

    private fun dispatchWidgetAction() {
        if (!widgetReady || widgetBusy || widgetQueue.isEmpty() || isFinishing || isDestroyed) return
        if (web.url != "$origin/assets/index.html") return
        val kind = widgetQueue.removeFirst()
        widgetBusy = true
        web.evaluateJavascript("(function(){return typeof window.fuelForwardWidgetQuickLog === 'function' && window.fuelForwardWidgetQuickLog(" + JSONObject.quote(kind) + ");})()") { result ->
            widgetBusy = false
            if (!isFinishing && !isDestroyed) {
                if (result != "true") {
                    widgetReturn = false
                    Toast.makeText(this, "Entry not added. Check Fuel Forward.", Toast.LENGTH_SHORT).show()
                } else {
                    val message = when {
                        kind == "fuel" -> "Fueling added"
                        kind == "lean" -> "Lean & Green added"
                        kind.startsWith("water") -> kind.removePrefix("water") + " oz water added"
                        else -> null
                    }
                    if (message != null) Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
                }
                if (widgetQueue.isNotEmpty()) dispatchWidgetAction()
                else if (widgetReturn) {
                    widgetReturn = false
                    moveTaskToBack(true)
                }
            }
        }
    }
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var exportText: String? = null
    private lateinit var updater: WebUpdater
    @Volatile private var updateDirectory: java.io.File? = null
    private var checkingUpdate = false

    private val permissionRequest = registerForActivityResult(
        PermissionController.createRequestPermissionResultContract()
    ) {
        askingHealth = false
        refresh(false)
    }

    private val fuelNotificationRequest = registerForActivityResult(ActivityResultContracts.RequestPermission()) {
        FuelAlarms.restore(this)
        send(FuelAlarms.status(this))
    }

    private val chooseScaleImages = registerForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        fileCallback?.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
        fileCallback = null
    }

    private fun readScaleImage(request: JSONObject) {
        val response = JSONObject().put("type", "scaleText").put("id", request.optString("id"))
        val lines = JSONArray()
        response.put("lines", lines)
        lifecycleScope.launch {
            try {
                val encoded = request.getString("jpeg")
                val bitmap = withContext(Dispatchers.IO) {
                    require(encoded.length <= 14000000)
                    val bytes = Base64.decode(encoded, Base64.DEFAULT)
                    val bounds = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
                    android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
                    require(bounds.outWidth in 1..1600 && bounds.outHeight in 1..4500)
                    requireNotNull(android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size))
                }
                val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                reader.process(InputImage.fromBitmap(bitmap, 0)).addOnSuccessListener { result ->
                    for (block in result.textBlocks) for (line in block.lines) {
                        val words = JSONArray()
                        for (word in line.elements) {
                            val box = word.boundingBox ?: continue
                            val rect = JSONObject().put("x0", box.left).put("x1", box.right)
                                .put("y0", box.top).put("y1", box.bottom)
                            words.put(JSONObject().put("text", word.text).put("bbox", rect).put("confidence", 0))
                        }
                        lines.put(JSONObject().put("text", line.text).put("words", words))
                    }
                }.addOnCompleteListener { reader.close(); send(response) }
            } catch (_: Exception) { send(response) }
        }
    }

    private val chooseFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        fileCallback?.onReceiveValue(uri?.let { arrayOf(it) })
        fileCallback = null
    }

    private var scanId: Int? = null
    private var scanMode = "nutrition"
    private var scanFile: java.io.File? = null
    private val takeLabelPhoto = registerForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val id = scanId
        val file = scanFile
        if (ok && id != null && file != null) recognizeLabel(id, Uri.fromFile(file))
        else finishLabelScan(id, null, "Photo cancelled.")
    }
    private val chooseLabelPhoto = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        val id = scanId
        if (uri != null && id != null) recognizeLabel(id, uri)
        else finishLabelScan(id, null, "Photo selection cancelled.")
    }

    private fun startLabelScan(id: Int, camera: Boolean, mode: String) {
        if (scanId != null) {
            send(JSONObject().put("type", "foodScanResult").put("id", id).put("status", "Another scan is active."))
            return
        }
        scanId = id
        scanMode = mode.takeIf { it in setOf("barcode", "nutrition", "front", "meal", "partner", "auto") } ?: "nutrition"
        try {
            if (camera) {
                val dir = java.io.File(cacheDir, "nutrition-labels").apply { mkdirs() }
                dir.listFiles()?.forEach { it.delete() }
                val file = java.io.File.createTempFile("label-", ".jpg", dir)
                scanFile = file
                takeLabelPhoto.launch(FileProvider.getUriForFile(this, packageName + ".labelphotos", file))
            } else chooseLabelPhoto.launch(arrayOf("image/*"))
        } catch (_: Exception) {
            finishLabelScan(id, null, "Photo source unavailable. Try another photo.")
        }
    }

    private fun recognizeLabel(id: Int, uri: Uri) {
        lifecycleScope.launch {
            try {
                if (scanMode == "meal") {
                    val photo = withContext(Dispatchers.IO) { mealPhotoPreview(uri) }
                    finishLabelScan(id, null, "Meal photo ready.", photo = photo)
                    return@launch
                }
                val image = withContext(Dispatchers.IO) { InputImage.fromFilePath(this@MainActivity, uri) }
                val autoPhoto = if (scanMode == "auto") withContext(Dispatchers.IO) { runCatching { mealPhotoPreview(uri) }.getOrNull() } else null
                fun readText(codes: JSONArray) {
                    val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                    recognizer.process(image).addOnSuccessListener { result ->
                        finishLabelScan(id, result.text.take(16000), "Review detected food.", codes, autoPhoto)
                    }.addOnFailureListener {
                        finishLabelScan(id, null, "Could not read label text.", codes, autoPhoto)
                    }.addOnCompleteListener { recognizer.close() }
                }
                if (scanMode == "partner") {
                    val scanner = BarcodeScanning.getClient(BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build())
                    scanner.process(image).addOnCompleteListener { task ->
                        val codes = JSONArray()
                        if (task.isSuccessful) task.result?.mapNotNull { it.rawValue }?.filter { it.matches(Regex("FFP1-[a-f0-9]{32}")) }?.forEach { codes.put(it) }
                        scanner.close()
                        finishLabelScan(id, null, "Partner invitation", codes)
                    }
                } else if (scanMode == "barcode" || scanMode == "auto") {
                    val opts = BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_UPC_A, Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8).build()
                    val scanner = BarcodeScanning.getClient(opts)
                    scanner.process(image).addOnCompleteListener { task ->
                        val codes = JSONArray()
                        if (task.isSuccessful) task.result?.mapNotNull { it.rawValue }?.distinct()?.forEach { codes.put(it) }
                        scanner.close()
                        readText(codes)
                    }
                } else readText(JSONArray())
            } catch (e: CancellationException) { throw e }
            catch (_: Exception) { finishLabelScan(id, null, if (scanMode == "meal") "Could not open meal photo." else "Could not open photo.") }
        }
    }

    private fun finishLabelScan(id: Int?, text: String?, status: String, codes: JSONArray = JSONArray(), photo: String? = null) {
        if (id == null || id != scanId) return
        scanFile?.delete()
        scanFile = null
        scanId = null
        send(JSONObject().put("type", "foodScanResult").put("id", id).put("text", text ?: "").put("status", status).put("barcodes", codes).put("photo", photo ?: JSONObject.NULL))
    }

    private fun validBarcode(code: String): Boolean {
        if (!code.matches(Regex("(?:[0-9]{8}|[0-9]{12}|[0-9]{13}|[0-9]{14})"))) return false
        val sum = code.dropLast(1).reversed().mapIndexed { i, c -> c.digitToInt() * if (i % 2 == 0) 3 else 1 }.sum()
        return (10 - sum % 10) % 10 == code.last().digitToInt()
    }

    // Only these fixed HTTPS services are called, never from the locked-down WebView.
    private fun requestJson(address: String, payload: JSONObject? = null): JSONObject {
        val c = URL(address).openConnection() as HttpURLConnection
        try {
            c.instanceFollowRedirects = false
            c.connectTimeout = 10000
            c.readTimeout = 12000
            c.useCaches = false
            c.setRequestProperty("User-Agent", "Fuel-Forward/1.2.16 (github.com/jkharris27/Nutrition-App)")
            c.setRequestProperty("Accept", "application/json")
            if (payload != null) {
                c.requestMethod = "POST"
                c.setRequestProperty("Content-Type", "application/json")
                c.doOutput = true
                val body = payload.toString().toByteArray(Charsets.UTF_8)
                c.setFixedLengthStreamingMode(body.size)
                c.outputStream.use { it.write(body) }
            }
            check(c.responseCode == 200)
            return c.inputStream.use { input ->
                val out = ByteArrayOutputStream()
                val buf = ByteArray(8192)
                while (true) {
                    val n = input.read(buf)
                    if (n < 0) break
                    check(out.size() + n <= 1024 * 1024)
                    out.write(buf, 0, n)
                }
                JSONObject(out.toString("UTF-8"))
            }
        } finally { c.disconnect() }
    }

    private fun lookupFoodBarcode(id: Int, code: String) {
        lifecycleScope.launch {
            val product = withContext(Dispatchers.IO) {
                if (!validBarcode(code)) null else runCatching {
                    val result = requestJson("https://world.openfoodfacts.org/api/v2/product/$code.json?fields=code,product_name,product_name_en,brands,serving_size,nutriments")
                    if (result.optInt("status") == 1) result.optJSONObject("product") else null
                }.getOrNull()
            }
            send(JSONObject().put("type", "foodBarcodeResult").put("id", id).put("code", code).put("product", product ?: JSONObject.NULL))
        }
    }

    // The WebView blocks all network loads. Search the same fixed public food
    // database endpoints through the native bridge, using only the submitted query.
    private fun searchFoodByName(id: Int, query: String, typicalOnly: Boolean) {
        val term = query.trim().take(100)
        lifecycleScope.launch {
            val results = withContext(Dispatchers.IO) {
                if (term.length < 2) Pair(null, null)
                else coroutineScope {
                    val encoded = java.net.URLEncoder.encode(term, "UTF-8")
                    val off = async {
                        if (typicalOnly) JSONArray() else runCatching {
                            requestJson("https://world.openfoodfacts.org/cgi/search.pl?search_terms=$encoded&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,product_name_en,brands,serving_size,nutriments").optJSONArray("products")
                        }.getOrNull()
                    }
                    val usda = async {
                        runCatching {
                            if (typicalOnly) {
                                val payload = JSONObject().put("query", term).put("pageSize", 15)
                                    .put("dataType", JSONArray(listOf("Survey (FNDDS)", "SR Legacy", "Foundation")))
                                requestJson("https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY", payload).optJSONArray("foods")
                            } else requestJson("https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY&pageSize=10&query=$encoded").optJSONArray("foods")
                        }.getOrNull()
                    }
                    Pair(off.await(), usda.await())
                }
            }
            send(JSONObject().put("type", "foodNameSearchResult").put("id", id).put("query", term).put("typicalOnly", typicalOnly)
                .put("off", results.first ?: JSONObject.NULL).put("usda", results.second ?: JSONObject.NULL))
        }
    }

    private fun lookupFoodPortions(id: Int, fdcId: Long) {
        lifecycleScope.launch {
            val portions = withContext(Dispatchers.IO) {
                if (fdcId !in 1L..Int.MAX_VALUE.toLong()) null else runCatching {
                    requestJson("https://api.nal.usda.gov/fdc/v1/food/$fdcId?api_key=DEMO_KEY").optJSONArray("foodPortions") ?: JSONArray()
                }.getOrNull()
            }
            send(JSONObject().put("type", "foodPortionsResult").put("id", id)
                .put("portions", portions ?: JSONObject.NULL))
        }
    }

    private fun mealPhotoPreview(uri: Uri): String {
        val source = if (uri.scheme == "file") android.graphics.ImageDecoder.createSource(java.io.File(requireNotNull(uri.path)))
            else android.graphics.ImageDecoder.createSource(contentResolver, uri)
        val bitmap = android.graphics.ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
            val maxSide = maxOf(info.size.width, info.size.height)
            val scale = minOf(1.0, 768.0 / maxSide)
            decoder.setTargetSize(maxOf(1, (info.size.width * scale).toInt()), maxOf(1, (info.size.height * scale).toInt()))
            decoder.allocator = android.graphics.ImageDecoder.ALLOCATOR_SOFTWARE
        }
        return try {
            val out = ByteArrayOutputStream()
            check(bitmap.compress(Bitmap.CompressFormat.JPEG, 72, out))
            "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        } finally { bitmap.recycle() }
    }

    private fun analyzeMealPhoto(id: Int, photo: String, notes: String, correcting: Boolean?, previousMeal: String) {
        lifecycleScope.launch {
            val response = withContext(Dispatchers.IO) {
                runCatching {
                    require(mealVisionUrl.startsWith("https://"))
                    val revising = correcting == true && previousMeal.isNotBlank()
                    if (!revising) require(photo.length <= 1330000 && photo.startsWith("data:image/jpeg;base64,"))
                    val c = URL(mealVisionUrl).openConnection() as HttpURLConnection
                    try {
                        c.instanceFollowRedirects = false
                        c.connectTimeout = 10000
                        c.readTimeout = 90000
                        c.useCaches = false
                        c.requestMethod = "POST"
                        c.setRequestProperty("Origin", origin)
                        c.setRequestProperty("Content-Type", "application/json")
                        c.setRequestProperty("Accept", "application/json")
                        c.doOutput = true
                        val payload = JSONObject().put("notes", notes.take(500)).put("correcting", correcting)
                        if (revising) payload.put("previousMeal", previousMeal.take(2400)) else payload.put("image", photo)
                        val bytes = payload.toString().toByteArray(Charsets.UTF_8)
                        c.setFixedLengthStreamingMode(bytes.size)
                        c.outputStream.use { it.write(bytes) }
                        val stream = if (c.responseCode == 200) c.inputStream else c.errorStream
                        val body = requireNotNull(stream).use { input ->
                            val out = ByteArrayOutputStream()
                            val buf = ByteArray(8192)
                            while (true) {
                                val n = input.read(buf)
                                if (n < 0) break
                                check(out.size() + n <= 65536)
                                out.write(buf, 0, n)
                            }
                            out.toString("UTF-8")
                        }
                        JSONObject(body)
                    } finally { c.disconnect() }
                }.getOrElse { error ->
                    if (error is CancellationException) throw error
                    val message = if (error is java.net.SocketTimeoutException) "The scan timed out. Try the same photo again."
                        else "Could not reach the meal scanner. Check your connection and try again."
                    JSONObject().put("error", message)
                }
            }
            send(JSONObject().put("type", "foodMealEstimate").put("id", id)
                .put("meal", response.optJSONObject("meal") ?: JSONObject.NULL)
                .put("status", response.optString("error", "Review the meal estimate.")))
        }
    }

    private val saveFile = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val text = exportText
        exportText = null
        val uri = result.data?.data
        if (result.resultCode == RESULT_OK && uri != null && text != null) {
            lifecycleScope.launch {
                try {
                    withContext(Dispatchers.IO) {
                        requireNotNull(contentResolver.openOutputStream(uri)).use { it.write(text.toByteArray(Charsets.UTF_8)) }
                    }
                    Toast.makeText(this@MainActivity, "File saved", Toast.LENGTH_SHORT).show()
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "Could not save file", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) acceptWidgetIntent(intent)
        web = WebView(this)
        if (savedInstanceState == null) acceptScaleShare(intent)
        val splash = android.widget.ImageView(this).apply {
            setImageResource(R.drawable.fuel_forward_icon)
            contentDescription = "Fuel Forward"
            scaleType = android.widget.ImageView.ScaleType.FIT_CENTER
            val padding = ((resources.displayMetrics.widthPixels - 112 * resources.displayMetrics.density) / 2).toInt().coerceAtLeast(0)
            setPadding(padding, 0, padding, 0)
            setBackgroundColor(android.graphics.Color.rgb(16, 25, 28))
        }
        val rootLayout = android.widget.FrameLayout(this)
        rootLayout.addView(web, -1, -1)
        rootLayout.addView(splash, -1, -1)
        setContentView(rootLayout)
        ViewCompat.setOnApplyWindowInsetsListener(web) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        updater = WebUpdater(this)
        updateDirectory = updater.activeDirectory()
        val bundled = WebViewAssetLoader.AssetsPathHandler(this)
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.PathHandler { path ->
                val mime = WebUpdater.mime[path]
                if (mime == null) null else {
                    val dir = updateDirectory
                    val downloaded = dir?.let { java.io.File(it, path) }
                    val response = if (downloaded?.isFile == true) {
                        runCatching {
                            WebResourceResponse(mime, if (mime == "image/png") null else "UTF-8", downloaded.inputStream())
                        }.getOrNull()
                    } else if (dir == null) bundled.handle(path) else null
                    response?.apply {
                        responseHeaders = mapOf(
                            "Cache-Control" to "no-store",
                            "Content-Security-Policy" to "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; manifest-src 'self'"
                        )
                    }
                }
            }).build()
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            javaScriptCanOpenWindowsAutomatically = false
            blockNetworkLoads = true
            cacheMode = WebSettings.LOAD_NO_CACHE
            allowFileAccessFromFileURLs = false
            allowUniversalAccessFromFileURLs = false
        }
        web.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                widgetReady = false
            }
            override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                widgetReady = url == "$origin/assets/index.html" && view.url == url
                if (widgetReady) {
                    rootLayout.removeView(splash)
                    QuickMeals.wake = checkQuickMeals
                    checkQuickMeals()
                    dispatchScaleShares()
                    dispatchWidgetAction()
                }
                // Keep the test badge on every local interface load, including downloaded updates.
                val isTest = isTestBuild
                if (!isTest || url != "$origin/assets/index.html" || view.url != url) return
                view.evaluateJavascript("""
                    (function() {
                        const header = document.querySelector('main > header');
                        const title = header && header.querySelector('h1');
                        if (!title || document.getElementById('nativeTestBadge')) return;
                        const badge = document.createElement('span');
                        badge.id = 'nativeTestBadge';
                        badge.textContent = 'TEST';
                        badge.setAttribute('aria-label', 'Test build');
                        badge.style.cssText = 'display:inline-block;vertical-align:middle;margin-left:6px;padding:3px 6px;border-radius:5px;background:#ffcf70;color:#302000;font-size:11px;font-weight:800;letter-spacing:0;line-height:1.2;';
                        title.style.fontSize = 'clamp(19px, 5.5vw, 28px)';
                        title.style.whiteSpace = 'nowrap';
                        title.appendChild(badge);
                        header.style.borderBottomColor = '#ffcf70';
                        const testUrl = 'https://jkharris27.github.io/Nutrition-App/test-install.html';
                        const rows = '0,0,0,0,1fc5b3e7f0,1043f5d410,175090f5d0,17564a55d0,175aa7e5d0,105ae01410,1fd55557f0,1a358000,17c6c847c0,d1f4fa6d0,1f58310d60,a3357d9d0,1e70094b80,120cdf6230,c5bf58fe0,1612b6edc0,9c7087b90,1385dbe6f0,ad430d360,1814a79bc0,1c6c8f3ba0,148c17bcd0,1153e01560,130ef3d5c0,14f8ea1f30,1b9e5170,1fc029f560,1056d7f1e0,1757585fa0,1755d7a930,1754ed06c0,104964a1c0,1fd24f3220,0,0,0,0'.split(',');
                        let path = '';
                        rows.forEach((row,y)=>{
                            const value = parseInt(row,16);
                            for(let x=0;x<41;x++) if(Math.floor(value/Math.pow(2,40-x))%2) path += 'M'+x+' '+y+'h1v1h-1z';
                        });
                        const qr = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 41 41" shape-rendering="crispEdges"><rect width="41" height="41" fill="white"/><path fill="#111715" d="'+path+'"/></svg>';
                        const qrUrl = 'data:image/svg+xml,' + encodeURIComponent(qr);
                        document.querySelectorAll('#openShare img, #shareDialog .shareqr').forEach(img=>{img.src=qrUrl;img.alt='QR code for Fuel Forward Test';});
                        const setText = (selector,value)=>{const element=document.querySelector(selector);if(element)element.textContent=value;};
                        setText('#shareTitle','Share Fuel Forward Test');
                        setText('#shareDialog > p.muted','Scan to install Fuel Forward Test');
                        setText('#shareDialog .sharelink',testUrl.replace('https://',''));
                        setText('#shareDialog .share-platform-note','Android test APK only. GitHub sign-in may be required.');
                        const openShare=document.getElementById('openShare');
                        if(openShare){openShare.title='Share Fuel Forward Test';openShare.setAttribute('aria-label','Share Fuel Forward Test');}
                        // Never fall back to the production URL on a WebView without the native bridge.
                        if(!window.ThriveHealth){
                            const copy = async()=>{try{await navigator.clipboard.writeText(testUrl);setText('#shareStatus','Test link copied.');}catch(e){setText('#shareStatus',testUrl);}};
                            const copyButton=document.getElementById('copyShare'),shareButton=document.getElementById('shareApp');
                            if(copyButton)copyButton.onclick=copy;
                            if(shareButton)shareButton.onclick=copy;
                        }

                    })();
                """.trimIndent(), null)
            }
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                return loader.shouldInterceptRequest(request.url)
                    ?: WebResourceResponse("text/plain", "UTF-8", 403, "Blocked", emptyMap(), java.io.ByteArrayInputStream(byteArrayOf()))
            }
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                return request.url.scheme != "https" || request.url.host != "appassets.androidplatform.net" || !request.url.path.orEmpty().startsWith("/assets/")
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                if (params.acceptTypes.any { it.startsWith("image/") }) {
                    chooseScaleImages.launch(arrayOf("image/*"))
                } else chooseFile.launch(arrayOf("application/json", "text/plain", "text/csv", "application/csv", "application/octet-stream"))
                return true
            }
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "ThriveHealth", setOf(origin)) { _, message, _, mainFrame, proxy ->
                if (mainFrame) {
                    reply = proxy
                    try {
                        val request = JSONObject(message.data.orEmpty())
                        when (request.optString("action")) {
                            "readScaleImage" -> readScaleImage(request)
                            "testVaultRequest" -> testVaultRequest(request)
                            "communityIssues" -> testVaultRequest(request, issues = true)
                            "foodCatalog" -> testVaultRequest(request, catalog = true)
                            "testVaultDiscover" -> {
                                val id = request.optString("id")
                                val code = TestSyncIdentityProvider.discover(this)
                                send(JSONObject().put("type", "testVaultResponse").put("id", id).put("code", code ?: ""))
                            }
                            "testVaultRemember" -> TestSyncIdentityProvider.remember(this, request.optString("code"))
                            "testVaultForget" -> TestSyncIdentityProvider.forget(this)
                            "testVaultOpenWeb" -> {
                                val code = TestSyncIdentityProvider.ownCode(this)
                                if (code != null) startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://jkharris27.github.io/Nutrition-App/#ff-sync=" + code)).addCategory(Intent.CATEGORY_BROWSABLE))
                            }
                            "connect" -> refresh(true)
                            "healthPermissions" -> openHealthPermissions()
                            "refresh" -> refresh(false)
                            "checkUpdate" -> checkInterfaceUpdate(false)
                            "foodScanCapability" -> send(JSONObject().put("type", "foodScanCapability").put("partnerQR", true).put("available", true).put("barcode", true).put("meal", true).put("mealRevision", true).put("autoPhoto", true).put("foodSearch", true).put("mealVision", mealVisionUrl.startsWith("https://")))
                            "analyzeMealPhoto" -> analyzeMealPhoto(request.getInt("id"), request.optString("photo"), request.optString("notes"), if (request.has("correcting")) request.optBoolean("correcting") else null, request.optString("previousMeal"))
                            "scanFoodCamera" -> startLabelScan(request.getInt("id"), true, request.optString("target"))
                            "scanFoodGallery" -> startLabelScan(request.getInt("id"), false, request.optString("target"))
                            "searchFoodByName" -> searchFoodByName(request.getInt("id"), request.optString("query"), request.optBoolean("typicalOnly", false))
                            "lookupFoodPortions" -> lookupFoodPortions(request.getInt("id"), request.optLong("fdcId", 0L))
                            "lookupFoodBarcode" -> lookupFoodBarcode(request.getInt("id"), request.optString("code"))
                            "copySuggestions" -> {
                                val text = request.optString("text")
                                val copied = if (text.isBlank() || text.length > 1_000_000) false else runCatching {
                                    (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager)
                                        .setPrimaryClip(ClipData.newPlainText("Fuel Forward suggestions", text))
                                    true
                                }.getOrDefault(false)
                                send(JSONObject().put("type", "suggestionResult").put("copied", copied))
                            }
                            "fuelAlarmStatus" -> send(FuelAlarms.status(this))
                            "scheduleFuelAlarm" -> QuickMeals.acceptSchedule(this, request)
                            "watchPartner" -> PartnerLink.configure(this,request)
                            "watchShareState" -> PartnerLink.progress(this,request.optString("event"),request.optString("stage"))
                            "quickMealsSaved" -> QuickMeals.acknowledge(this, request.optString("id"))
                            "homeWidgetSnapshot" -> if (!QuickMeals.hasPending(this)) {
                                FuelForwardWidget.save(this, request)
                                QuickMeals.coaching(this,request)
                            }
                            "fuelNotificationPermission" -> {
                                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                                    fuelNotificationRequest.launch(Manifest.permission.POST_NOTIFICATIONS)
                                } else {
                                    startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
                                }
                            }
                            "fuelExactPermission" -> if (Build.VERSION.SDK_INT >= 31 && !FuelAlarms.exact(this)) {
                                runCatching { startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName"))) }
                            }
                            "export" -> export(request)
                            "supportOpen" -> {
                                val url = when (request.optString("provider")) {
                                    "paypal" -> "https://paypal.me/jkharris27"
                                    "venmo" -> "https://venmo.com/u/harrisj1122"
                                    "cashapp" -> "https://cash.app/\$harrisj1122"
                                    else -> null
                                }
                                if (url != null) runCatching {
                                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE))
                                }.onFailure { Toast.makeText(this, "Could not open payment app. Copy the identifier instead.", Toast.LENGTH_LONG).show() }
                            }
                            "supportCopy" -> {
                                val identifier = when (request.optString("provider")) {
                                    "paypal" -> "@jkharris27"
                                    "venmo" -> "@harrisj1122"
                                    "cashapp" -> "\$harrisj1122"
                                    "zelle" -> "+1 970-948-2204"
                                    else -> null
                                }
                                if (identifier != null) {
                                    (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager)
                                        .setPrimaryClip(ClipData.newPlainText("Payment identifier", identifier))
                                    Toast.makeText(this, "Copied", Toast.LENGTH_SHORT).show()
                                }
                            }
                            "copyLink" -> {
                                (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager)
                                    .setPrimaryClip(ClipData.newPlainText(shareAppName, appLink))
                                Toast.makeText(this, "Link copied", Toast.LENGTH_SHORT).show()
                            }
                            "shareLink" -> startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
                                type = "text/plain"; putExtra(Intent.EXTRA_TEXT, appLink)
                            }, "Share " + shareAppName))
                        }
                    } catch (_: Exception) { }
                }
            }
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript(
                    "(function(){return typeof window.dismissFuelForwardSettings === 'function' && window.dismissFuelForwardSettings();})()"
                ) { handled ->
                    if (handled != "true" && !isFinishing && !isDestroyed) {
                        // Outside Settings preserve Android's normal Back behavior.
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                        isEnabled = true
                    }
                }
            }
        })
        web.loadUrl("$origin/assets/index.html")
        if (widgetQueue.isEmpty()) checkInterfaceUpdate(true)
    }


    // The WebView remains network-blocked. Only this fixed encrypted vault API is proxied.
    private fun testVaultRequest(request: JSONObject, issues: Boolean = false, catalog: Boolean = false) {
        val id = request.optString("id")
        val method = if (issues) "GET" else request.optString("method")
        val auth = request.optString("auth")
        val body = request.optString("body")
        // Catalog requests can only read published items or submit a small suggestion.
        // Never forward a personal vault credential, query string or caller-provided URL.
        val valid = when {
            catalog -> auth.isEmpty() && ((method == "GET" && body.isEmpty()) ||
                (method == "POST" && body.length in 1..4096))
            issues -> true
            else -> Regex("^[a-f0-9]{64}$").matches(auth) && method in setOf("GET", "PUT") && body.length <= 2_000_000
        }
        if (!valid) {
            send(JSONObject().put("type", "testVaultResponse").put("id", id).put("status", 400).put("body", "{}"))
            return
        }
        lifecycleScope.launch {
            val response = withContext(Dispatchers.IO) {
                var conn: HttpURLConnection? = null
                try {
                    val page = request.optInt("page", 1).coerceIn(1, 10)
                    val address = if (issues) "https://api.github.com/repos/jkharris27/Nutrition-App/issues?state=all&per_page=50&creator=github-actions%5Bbot%5D&page=$page"
                        else if (catalog) "https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/catalog"
                        else "https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/vault"
                    val c = URL(address).openConnection() as HttpURLConnection
                    conn = c
                    c.instanceFollowRedirects = false
                    c.connectTimeout = 15000
                    c.readTimeout = 15000
                    c.requestMethod = method
                    c.setRequestProperty("Origin", origin)
                    if (issues || catalog) c.setRequestProperty("User-Agent", "Fuel-Forward") else c.setRequestProperty("Authorization", "Bearer " + auth)
                    c.setRequestProperty("Cache-Control", "no-store")
                    if (method == "PUT" || (catalog && method == "POST")) {
                        c.doOutput = true
                        c.setRequestProperty("Content-Type", "application/json")
                        c.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
                    }
                    val status = c.responseCode
                    val stream = if (status in 200..299) c.inputStream else c.errorStream
                    val result = stream?.use { input ->
                        val out = ByteArrayOutputStream()
                        val buf = ByteArray(8192)
                        while (true) {
                            val n = input.read(buf)
                            if (n < 0) break
                            if (out.size() + n > 2_100_000) throw IllegalStateException("Response too large")
                            out.write(buf, 0, n)
                        }
                        out.toString("UTF-8")
                    } ?: "{}"
                    JSONObject().put("status", status).put("body", result)
                } catch (_: Exception) {
                    JSONObject().put("status", 503).put("body", "{}")
                } finally { conn?.disconnect() }
            }
            send(response.put("type", "testVaultResponse").put("id", id))
        }
    }

    private var manualUpdateRequested = false

    private fun checkInterfaceUpdate(startup: Boolean) {
        if (!startup) manualUpdateRequested = true
        if (checkingUpdate) return
        checkingUpdate = true
        lifecycleScope.launch {
            val result = withContext(Dispatchers.IO) { updater.check() }
            checkingUpdate = false
            val manual = manualUpdateRequested
            manualUpdateRequested = false
            if (result.apkUrl != null && result.version != null) {
                if (manual) send(JSONObject().put("type", "update").put("status", result.status))
                if (!isFinishing && !isDestroyed) {
                    val dialog = android.app.AlertDialog.Builder(this@MainActivity)
                        .setTitle("Android app update required")
                        .setMessage(if (isTestBuild) "Fuel Forward ${result.version} is available for production. It is a separate installation from this test build." else "Fuel Forward ${result.version} requires an updated Android app, not just an interface update. Install over your existing app to keep your records and settings.")
                        .setNegativeButton("Later", null)
                        .setPositiveButton(if (isTestBuild) "Open production download" else "Install Update") { _, _ ->
                            runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(result.apkUrl)).addCategory(Intent.CATEGORY_BROWSABLE)) }
                                .onFailure { Toast.makeText(this@MainActivity, "Could not open the download. Check your browser and try again.", Toast.LENGTH_LONG).show() }
                        }
                    dialog.show()
                }
                return@launch
            }
            // Keep the current page stable while the user is entering data.
            // Automatic interface downloads become active on the next launch.
            if (!manual) return@launch
            if (result.changed || updater.activeDirectory() != updateDirectory) {
                updateDirectory = updater.activeDirectory()
                reply = null
                web.loadUrl("$origin/assets/index.html")
                if (result.changed) Toast.makeText(this@MainActivity, result.status, Toast.LENGTH_SHORT).show()
            } else {
                send(JSONObject().put("type", "update").put("status", result.status))
            }
        }
    }

    override fun onConfigurationChanged(newConfig: android.content.res.Configuration) {
        super.onConfigurationChanged(newConfig)
        // Keep the current document, including its open panel and in-flight sync.
        if (::web.isInitialized) {
            ViewCompat.requestApplyInsets(web)
            web.requestLayout()
            web.invalidate()
        }
    }

    private fun openHealthPermissions() {
        healthRead?.cancel()
        healthRead = null
        if (Build.VERSION.SDK_INT >= 34) {
            val intent = Intent(android.health.connect.HealthConnectManager.ACTION_MANAGE_HEALTH_PERMISSIONS)
                .putExtra(Intent.EXTRA_PACKAGE_NAME, packageName)
            if (runCatching { startActivity(intent) }.isSuccess) return
        }
        refresh(true)
    }

    override fun onPause() {
        foreground=false
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        foreground=true
        checkQuickMeals()
        QuickMeals.restore(this)
        FuelAlarms.restore(this)
        if (reply != null) { refresh(false); send(FuelAlarms.status(this)) }
    }

    private fun send(data: JSONObject) {
        runCatching { reply?.postMessage(data.toString()) }
    }

    private fun refresh(ask: Boolean) {
        if (askingHealth) return
        // Passive reads share a result. A user permission request takes priority.
        if (!ask && healthRead?.isActive == true) return
        if (ask) healthRead?.cancel()
        healthRead = lifecycleScope.launch {
            try {
                kotlinx.coroutines.withTimeout(45_000L) { readHealth(ask) }
            } catch (_: kotlinx.coroutines.TimeoutCancellationException) {
                send(JSONObject().put("type", "healthDelay").put("status", "Health Connect took too long. Tap Refresh to retry."))
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                askingHealth = false
                send(JSONObject().put("connected", false).put("status", "Health Connect could not be read. Check permissions and try again."))
            }
        }
    }

    private suspend fun readHealth(ask: Boolean) {
        val status = HealthConnectClient.getSdkStatus(this@MainActivity)
        if (status != HealthConnectClient.SDK_AVAILABLE) {
            send(JSONObject().put("connected", false).put("status", "Health Connect unavailable. Check your Android settings or update Health Connect."))
            return
        }
        val client = HealthConnectClient.getOrCreate(this@MainActivity)
        val granted = client.permissionController.getGrantedPermissions()
        val historyPermission = HealthPermission.PERMISSION_READ_HEALTH_DATA_HISTORY
        val supportsHistory = client.features.getFeatureStatus(HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_HISTORY) == HealthConnectFeatures.FEATURE_STATUS_AVAILABLE
        val missing = (if (supportsHistory) permissions + historyPermission else permissions) - granted
        if (ask && missing.isNotEmpty()) {
            askingHealth = true
            permissionRequest.launch(missing)
            return
        }
        if (granted.none { it in permissions }) {
            send(JSONObject().put("connected", false).put("needsPermissions", true)
                .put("status", "Fuel Forward has no Health Connect read permissions."))
            return
        }
        val zone = ZoneId.systemDefault()
        val date = LocalDate.now(zone)
        val now = Instant.now()
        val result = JSONObject().put("date", date.toString()).put("connected", true)
            .put("stepsAllowed", stepsPermission in granted)
        val notes = mutableListOf<String>()
        if (stepsPermission in granted) {
            try {
                val start = date.atStartOfDay(zone).toInstant()
                val end = date.plusDays(1).atStartOfDay(zone).toInstant()
                // Use the entire calendar day, including records whose end is later
                // than the current time (some providers publish partial-day buckets).
                val range = TimeRangeFilter.between(start, end)
                val samsungOrigin = setOf(DataOrigin("com.sec.android.app.shealth"))
                val combined = client.aggregate(AggregateRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL), timeRangeFilter = range
                ))[StepsRecord.COUNT_TOTAL]
                val samsung = try {
                    client.aggregate(AggregateRequest(
                        metrics = setOf(StepsRecord.COUNT_TOTAL), timeRangeFilter = range,
                        dataOriginFilter = samsungOrigin
                    ))[StepsRecord.COUNT_TOTAL]
                } catch (e: CancellationException) { throw e } catch (_: Exception) { null }
                // Inspect the same provider's individual records, but only use a raw
                // sum if the records describe one device and have no time overlap.
                var rawTotal: Long? = null
                var safeRaw: Long? = null
                var rawDetail = "raw unavailable"
                try {
                    val rows = mutableListOf<StepsRecord>()
                    var token: String? = null
                    do {
                        val response = client.readRecords(ReadRecordsRequest(
                            recordType = StepsRecord::class,
                            timeRangeFilter = range, dataOriginFilter = samsungOrigin,
                            pageSize = 1000, pageToken = token
                        ))
                        rows.addAll(response.records)
                        token = response.pageToken
                    } while (token != null && rows.size < 10000)
                    val unique = rows.distinctBy { listOf(it.startTime, it.endTime, it.count, it.metadata.device) }
                        .sortedBy { it.startTime }
                    val complete = token == null
                    val sameDevice = unique.isNotEmpty() && unique.all { it.metadata.device == unique.first().metadata.device }
                    val noOverlap = unique.zipWithNext().all { (a, b) -> a.endTime <= b.startTime }
                    val withinDay = unique.all { it.startTime >= start && it.startTime <= now && it.endTime <= end }
                    if (complete && unique.isNotEmpty()) {
                        rawTotal = unique.sumOf { it.count }
                        if (sameDevice && noOverlap && withinDay) safeRaw = rawTotal
                    }
                    rawDetail = "${unique.size} records, raw ${rawTotal ?: "n/a"}" +
                        if (safeRaw != null) " (nonoverlapping)" else " (aggregate retained)"
                } catch (e: CancellationException) { throw e } catch (_: Exception) { }
                val useRaw = safeRaw != null && safeRaw in 1L..200000L
                val useSamsung = samsung != null && samsung > 0L
                val count = if (useRaw) safeRaw else if (useSamsung) samsung else combined
                val source = if (useRaw) "Samsung Health records" else if (useSamsung) "Samsung Health" else "Health Connect"
                if (count != null) {
                    result.put("steps", count).put("stepsReadAt", System.currentTimeMillis())
                        .put("stepsDataOrigin", source)
                    notes.add("Steps synced: $count via $source · Samsung aggregate: ${samsung ?: "n/a"} · All sources: ${combined ?: "n/a"} · $rawDetail")
                    // Publish the live step count before fetching body history.
                    send(JSONObject().put("type", "stepsSync").put("date", date.toString())
                        .put("connected", true).put("steps", count)
                        .put("stepsReadAt", result.getLong("stepsReadAt"))
                        .put("stepsDataOrigin", source).put("status", notes.last()))
                } else notes.add("No steps available yet")
            } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("Steps could not sync") }
        }
        if (stepsPermission !in granted) notes.add("Steps permission missing")
        // Report the live connection even when no steps have arrived yet.
        // Reading years of measurements can take longer than a dashboard refresh.
        if (!result.has("steps")) {
            send(JSONObject(result.toString()).put("type", "stepsSync").put("status", notes.joinToString(" · ")))
        }
        val historyStart = if (historyPermission in granted) Instant.EPOCH else now.minusSeconds(29L * 86400)
        if (weightPermission in granted) {
            try {
                val weights = JSONArray()
                var token: String? = null
                do {
                    val response = client.readRecords(ReadRecordsRequest(
                        recordType = WeightRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(historyStart, now),
                        ascendingOrder = false, pageSize = 1000, pageToken = token
                    ))
                    response.records.forEach { weight ->
                        weights.put(JSONObject().put("date", weight.time.atZone(weight.zoneOffset ?: zone).toLocalDate().toString())
                            .put("weightLb", weight.weight.inKilograms * 2.20462262185).put("time", weight.time.toEpochMilli()).put("origin", weight.metadata.dataOrigin.packageName))
                    }
                    token = response.pageToken
                } while (token != null)
                result.put("weights", weights)
                notes.add(if (weights.length() > 0) "Weight history synced" else "No recent weight available")
            } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("Weight could not sync") }
        }
        if (fatPermission in granted) {
            try {
                val fats = JSONArray()
                var token: String? = null
                do {
                    val response = client.readRecords(ReadRecordsRequest(
                        recordType = BodyFatRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(historyStart, now),
                        ascendingOrder = false, pageSize = 1000, pageToken = token
                    ))
                    response.records.forEach { fat ->
                        fats.put(JSONObject().put("date", fat.time.atZone(fat.zoneOffset ?: zone).toLocalDate().toString())
                            .put("percent", fat.percentage.value).put("time", fat.time.toEpochMilli()).put("origin", fat.metadata.dataOrigin.packageName))
                    }
                    token = response.pageToken
                } while (token != null)
                result.put("bodyFats", fats)
                notes.add(if (fats.length() > 0) "Body fat history synced" else "No recent body fat available")
            } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("Body fat could not sync") }
        }
        val composition = JSONArray()
        if (HealthPermission.getReadPermission(HeightRecord::class) in granted) {
            try {
                var token: String? = null
                do {
                    val response = client.readRecords(ReadRecordsRequest(
                        recordType = HeightRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(historyStart, now),
                        ascendingOrder = false, pageSize = 1000, pageToken = token
                    ))
                    response.records.forEach { item ->
                        composition.put(JSONObject().put("key", "heightM").put("value", item.height.inMeters)
                            .put("date", item.time.atZone(item.zoneOffset ?: zone).toLocalDate().toString())
                            .put("time", item.time.toEpochMilli()).put("origin", item.metadata.dataOrigin.packageName))
                    }
                    token = response.pageToken
                } while (token != null)
            } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("heightM could not sync") }
        }
        if (HealthPermission.getReadPermission(LeanBodyMassRecord::class) in granted) {
            try {
                var token: String? = null
                do {
                    val response = client.readRecords(ReadRecordsRequest(
                        recordType = LeanBodyMassRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(historyStart, now),
                        ascendingOrder = false, pageSize = 1000, pageToken = token
                    ))
                    response.records.forEach { item ->
                        composition.put(JSONObject().put("key", "fatFreeLb").put("value", item.mass.inKilograms * 2.20462262185)
                            .put("date", item.time.atZone(item.zoneOffset ?: zone).toLocalDate().toString())
                            .put("time", item.time.toEpochMilli()).put("origin", item.metadata.dataOrigin.packageName))
                    }
                    token = response.pageToken
                } while (token != null)
            } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("fatFreeLb could not sync") }
        }
        if (HealthPermission.getReadPermission(BodyWaterMassRecord::class) in granted) {
            try {
                var token: String? = null
                do {
                    val response = client.readRecords(ReadRecordsRequest(
                        recordType = BodyWaterMassRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(historyStart, now),
                        ascendingOrder = false, pageSize = 1000, pageToken = token
                    ))
                    response.records.forEach { item ->
                        composition.put(JSONObject().put("key", "waterLb").put("value", item.mass.inKilograms * 2.20462262185)
                            .put("date", item.time.atZone(item.zoneOffset ?: zone).toLocalDate().toString())
                            .put("time", item.time.toEpochMilli()).put("origin", item.metadata.dataOrigin.packageName))
                    }
                    token = response.pageToken
                } while (token != null)
            } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("waterLb could not sync") }
        }
        if (HealthPermission.getReadPermission(BoneMassRecord::class) in granted) {
            try {
                var token: String? = null
                do {
                    val response = client.readRecords(ReadRecordsRequest(
                        recordType = BoneMassRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(historyStart, now),
                        ascendingOrder = false, pageSize = 1000, pageToken = token
                    ))
                    response.records.forEach { item ->
                        composition.put(JSONObject().put("key", "boneLb").put("value", item.mass.inKilograms * 2.20462262185)
                            .put("date", item.time.atZone(item.zoneOffset ?: zone).toLocalDate().toString())
                            .put("time", item.time.toEpochMilli()).put("origin", item.metadata.dataOrigin.packageName))
                    }
                    token = response.pageToken
                } while (token != null)
            } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("boneLb could not sync") }
        }
        if (HealthPermission.getReadPermission(BasalMetabolicRateRecord::class) in granted) {
            try {
                var token: String? = null
                do {
                    val response = client.readRecords(ReadRecordsRequest(
                        recordType = BasalMetabolicRateRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(historyStart, now),
                        ascendingOrder = false, pageSize = 1000, pageToken = token
                    ))
                    response.records.forEach { item ->
                        composition.put(JSONObject().put("key", "bmr").put("value", item.basalMetabolicRate.inKilocaloriesPerDay)
                            .put("date", item.time.atZone(item.zoneOffset ?: zone).toLocalDate().toString())
                            .put("time", item.time.toEpochMilli()).put("origin", item.metadata.dataOrigin.packageName))
                    }
                    token = response.pageToken
                } while (token != null)
            } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("bmr could not sync") }
        }
        result.put("composition", composition)
        if (missing.isNotEmpty()) notes.add("Tap Connect to grant missing permissions")
        send(result.put("status", notes.joinToString(" · ")))
    }

    private fun export(request: JSONObject) {
        if (exportText != null) return
        val data = request.optString("text")
        if (data.length > 10_000_000) {
            Toast.makeText(this, "Backup too large", Toast.LENGTH_LONG).show(); return
        }
        exportText = data
        val mime = request.optString("mime").takeIf { it in setOf("application/json", "text/csv", "text/calendar") } ?: "text/plain"
        saveFile.launch(Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = mime
            putExtra(Intent.EXTRA_TITLE, request.optString("name", "thrivestride-backup.json").take(120))
        })
    }

    override fun onDestroy() {
        reply = null
        fileCallback?.onReceiveValue(null)
        fileCallback = null
        if (QuickMeals.wake === checkQuickMeals) QuickMeals.wake = null
        web.destroy()
        super.onDestroy()
    }
}
