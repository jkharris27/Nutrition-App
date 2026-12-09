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
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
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
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import org.json.JSONArray
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class MainActivity : ComponentActivity() {
    private val origin = "https://appassets.androidplatform.net"
    private val appLink = "https://jkharris27.github.io/Nutrition-App/install.html"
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
    private var syncing = false
    private lateinit var web: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var exportText: String? = null
    private lateinit var updater: WebUpdater
    @Volatile private var updateDirectory: java.io.File? = null
    private var checkingUpdate = false

    private val permissionRequest = registerForActivityResult(
        PermissionController.createRequestPermissionResultContract()
    ) { refresh(false) }

    private val fuelNotificationRequest = registerForActivityResult(ActivityResultContracts.RequestPermission()) {
        FuelAlarms.restore(this)
        send(FuelAlarms.status(this))
    }

    private val chooseFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        fileCallback?.onReceiveValue(uri?.let { arrayOf(it) })
        fileCallback = null
    }

    private var scanId: Int? = null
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

    private fun startLabelScan(id: Int, camera: Boolean) {
        if (scanId != null) {
            send(JSONObject().put("type", "foodScanResult").put("id", id).put("status", "Another scan is active."))
            return
        }
        scanId = id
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
                val image = withContext(Dispatchers.IO) { InputImage.fromFilePath(this@MainActivity, uri) }
                val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                recognizer.process(image).addOnSuccessListener { result ->
                    finishLabelScan(id, result.text.take(16000), "Review extracted label.")
                }.addOnFailureListener {
                    finishLabelScan(id, null, "Could not read label. Try a clear photo.")
                }.addOnCompleteListener { recognizer.close() }
            } catch (e: CancellationException) { throw e }
            catch (_: Exception) { finishLabelScan(id, null, "Could not open photo.") }
        }
    }

    private fun finishLabelScan(id: Int?, text: String?, status: String) {
        if (id == null || id != scanId) return
        scanFile?.delete()
        scanFile = null
        scanId = null
        send(JSONObject().put("type", "foodScanResult").put("id", id).put("text", text ?: "").put("status", status))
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
        web = WebView(this)
        setContentView(web, ViewGroup.LayoutParams(-1, -1))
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
                chooseFile.launch(arrayOf("application/json", "text/plain", "text/csv", "application/csv", "application/octet-stream"))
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
                            "connect" -> refresh(true)
                            "refresh" -> refresh(false)
                            "checkUpdate" -> checkInterfaceUpdate(false)
                            "foodScanCapability" -> send(JSONObject().put("type", "foodScanCapability").put("available", true))
                            "scanFoodCamera" -> startLabelScan(request.getInt("id"), true)
                            "scanFoodGallery" -> startLabelScan(request.getInt("id"), false)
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
                            "scheduleFuelAlarm" -> FuelAlarms.sync(this, request)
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
                            "copyLink" -> {
                                (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager)
                                    .setPrimaryClip(ClipData.newPlainText("Fuel Forward", appLink))
                                Toast.makeText(this, "Link copied", Toast.LENGTH_SHORT).show()
                            }
                            "shareLink" -> startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
                                type = "text/plain"; putExtra(Intent.EXTRA_TEXT, appLink)
                            }, "Share Fuel Forward"))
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
        web.loadData("<html><body style='background:#10191c;color:white;font-family:sans-serif;padding:24px'>Opening ThriveStride…</body></html>", "text/html", "UTF-8")
        checkInterfaceUpdate(true)
    }

    private fun checkInterfaceUpdate(startup: Boolean) {
        if (checkingUpdate) return
        checkingUpdate = true
        lifecycleScope.launch {
            val result = withContext(Dispatchers.IO) { updater.check() }
            checkingUpdate = false
            if (startup || result.changed) {
                updateDirectory = updater.activeDirectory()
                reply = null
                web.loadUrl("$origin/assets/index.html")
                if (result.changed) Toast.makeText(this@MainActivity, result.status, Toast.LENGTH_SHORT).show()
            } else {
                send(JSONObject().put("type", "update").put("status", result.status))
            }
        }
    }

    override fun onResume() {
        super.onResume()
        FuelAlarms.restore(this)
        if (reply != null) { refresh(false); send(FuelAlarms.status(this)) }
    }

    private fun send(data: JSONObject) {
        runCatching { reply?.postMessage(data.toString()) }
    }

    private fun refresh(ask: Boolean) {
        if (syncing) return
        syncing = true
        lifecycleScope.launch {
            try {
                val status = HealthConnectClient.getSdkStatus(this@MainActivity)
                if (status != HealthConnectClient.SDK_AVAILABLE) {
                    send(JSONObject().put("connected", false).put("status", "Health Connect unavailable. Check your Android settings or update Health Connect."))
                    return@launch
                }
                val client = HealthConnectClient.getOrCreate(this@MainActivity)
                val granted = client.permissionController.getGrantedPermissions()
                val missing = permissions - granted
                if (ask && missing.isNotEmpty()) {
                    permissionRequest.launch(missing)
                    return@launch
                }
                val zone = ZoneId.systemDefault()
                val date = LocalDate.now(zone)
                val now = Instant.now()
                val result = JSONObject().put("date", date.toString()).put("connected", granted.any { it in permissions })
                val notes = mutableListOf<String>()
                if (stepsPermission in granted) {
                    try {
                        val count = client.aggregate(AggregateRequest(
                            metrics = setOf(StepsRecord.COUNT_TOTAL),
                            timeRangeFilter = TimeRangeFilter.between(date.atStartOfDay(zone).toInstant(), now)
                        ))[StepsRecord.COUNT_TOTAL]
                        if (count != null) result.put("steps", count)
                        notes.add(if (count != null) "Steps synced" else "No steps available yet")
                    } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("Steps could not sync") }
                }
                val historyStart = now.minusSeconds(29L * 86400)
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
                                    .put("weightLb", weight.weight.inKilograms * 2.20462262185).put("time", weight.time.toEpochMilli()))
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
                                    .put("percent", fat.percentage.value).put("time", fat.time.toEpochMilli()))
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
                                    .put("time", item.time.toEpochMilli()))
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
                                    .put("time", item.time.toEpochMilli()))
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
                                    .put("time", item.time.toEpochMilli()))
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
                                    .put("time", item.time.toEpochMilli()))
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
                                    .put("time", item.time.toEpochMilli()))
                            }
                            token = response.pageToken
                        } while (token != null)
                    } catch (e: CancellationException) { throw e } catch (_: Exception) { notes.add("bmr could not sync") }
                }
                result.put("composition", composition)
                if (missing.isNotEmpty()) notes.add("Tap Connect to grant missing permissions")
                send(result.put("status", notes.joinToString(" · ")))
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                send(JSONObject().put("connected", false).put("status", "Health Connect could not be read. Check permissions and try again."))
            } finally {
                syncing = false
            }
        }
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
        web.destroy()
        super.onDestroy()
    }
}
