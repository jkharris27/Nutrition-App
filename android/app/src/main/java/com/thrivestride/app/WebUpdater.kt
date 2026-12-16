package com.thrivestride.app

import android.content.Context
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Fetch only public, revision-pinned interface assets from our own repository.
 * WebView itself remains offline and retains the same local storage origin.
 */
internal class WebUpdater(private val context: Context) {
    companion object {
        private const val REF_URL = "https://api.github.com/repos/jkharris27/Nutrition-App/git/ref/heads/main"
        private const val RAW_BASE = "https://raw.githubusercontent.com/jkharris27/Nutrition-App/"
        private val SHA = Regex("[0-9a-f]{40}")
        val mime = mapOf(
            "index.html" to "text/html",
            "app.js" to "application/javascript",
            "styles.css" to "text/css",
            "manifest.webmanifest" to "application/manifest+json",
            "icon-192.png" to "image/png",
            "icon-512.png" to "image/png",
            "share-qr.svg" to "image/svg+xml",
            "sw.js" to "application/javascript"
        )
    }
    private val root = File(context.filesDir, "web-updates")
    private val prefs = context.getSharedPreferences("web-updater", Context.MODE_PRIVATE)
    private val nativeVersion = context.packageManager.getPackageInfo(context.packageName, 0).longVersionCode
    data class Result(val changed: Boolean, val status: String, val version: String? = null, val apkUrl: String? = null)

    // Only offer a published, uploaded production APK, not an unbuilt main commit.
    private fun publishedNativeUpdate(deadline: Long, minimumNativeVersion: Long): Result? {
        val release = JSONObject(fetch("https://api.github.com/repos/jkharris27/Nutrition-App/releases/latest", 256 * 1024, deadline).toString(Charsets.UTF_8))
        if (release.optBoolean("draft") || release.optBoolean("prerelease")) return null
        val tag = release.optString("tag_name")
        val match = Regex("v([0-9]{1,4})\\.([0-9]{1,3})\\.([0-9]{1,3})").matchEntire(tag) ?: return null
        val (major, minor, patch) = match.destructured
        val code = major.toLong() * 1000000L + minor.toLong() * 1000L + patch.toLong()
        if (!shouldOfferNativeUpdate(nativeVersion, minimumNativeVersion, code)) return null
        val version = tag.removePrefix("v")
        val name = "Fuel-Forward-$version.apk"
        val expected = "https://github.com/jkharris27/Nutrition-App/releases/download/$tag/$name"
        val assets = release.optJSONArray("assets") ?: return null
        for (i in 0 until assets.length()) {
            val asset = assets.optJSONObject(i) ?: continue
            if (asset.optString("name") == name && asset.optString("state") == "uploaded" &&
                asset.optString("browser_download_url") == expected && asset.optLong("size") > 0L)
                return Result(false, "Android app update $version is required.", version, expected)
        }
        return null
    }

    private fun manifest(dir: File) = JSONObject(File(dir, "native-web.json").readText())
    private fun compatible(m: JSONObject): Boolean =
        m.optInt("schema") == 1 &&
        m.optLong("minimumNativeVersion", Long.MAX_VALUE) <= nativeVersion &&
        m.optLong("webVersion", -1) >= nativeVersion

    fun activeDirectory(): File? {
        val sha = prefs.getString("active", null) ?: return null
        if (!SHA.matches(sha)) return null
        val dir = File(root, sha)
        return runCatching {
            if (compatible(manifest(dir)) && mime.keys.all { File(dir, it).let { file -> file.isFile && file.length() > 0 } }) dir else null
        }.getOrNull()
    }

    // Bounded reads, no redirects, cookies, credentials, or user data.
    private fun fetch(address: String, maxBytes: Int, deadline: Long): ByteArray {
        val remaining = deadline - android.os.SystemClock.elapsedRealtime()
        require(remaining > 0) { "Update check timed out" }
        val conn = URL(address).openConnection() as HttpURLConnection
        try {
            conn.instanceFollowRedirects = false
            conn.connectTimeout = minOf(2500L, remaining).toInt().coerceAtLeast(1)
            conn.readTimeout = minOf(2500L, remaining).toInt().coerceAtLeast(1)
            conn.useCaches = false
            conn.requestMethod = "GET"
            conn.setRequestProperty("User-Agent", "ThriveStride-Android-Updater")
            conn.setRequestProperty("Accept", "*/*")
            check(conn.responseCode == 200) { "Update download unavailable" }
            check(conn.contentLengthLong <= maxBytes) { "Update file too large" }
            return conn.inputStream.use { input ->
                val out = ByteArrayOutputStream()
                val buf = ByteArray(8192)
                while (true) {
                    check(android.os.SystemClock.elapsedRealtime() < deadline) { "Update check timed out" }
                    val n = input.read(buf)
                    if (n < 0) break
                    check(out.size() + n <= maxBytes) { "Update file too large" }
                    out.write(buf, 0, n)
                }
                out.toByteArray().also { check(it.isNotEmpty()) }
            }
        } finally { conn.disconnect() }
    }

    @Synchronized
    fun check(): Result {
        val deadline = android.os.SystemClock.elapsedRealtime() + 8500
        var stage: File? = null
        try {
            val ref = JSONObject(fetch(REF_URL, 128 * 1024, deadline).toString(Charsets.UTF_8))
            val sha = ref.getJSONObject("object").getString("sha")
            check(SHA.matches(sha))
            val current = activeDirectory()
            if (current?.name == sha) return Result(false, "Interface is up to date.")
            val prefix = "$RAW_BASE$sha/"
            val manifestBytes = fetch(prefix + "native-web.json", 16 * 1024, deadline)
            val m = JSONObject(manifestBytes.toString(Charsets.UTF_8))
            val minimum = m.optLong("minimumNativeVersion", -1)
            val webVersion = m.optLong("webVersion", -1)
            if (m.optInt("schema") != 1 || minimum !in 1L..webVersion || webVersion > 2100000000L)
                return Result(false, "Update format is not supported by this app.")
            // Web-only releases are installed in place, even when a matching APK exists.
            // Offer a signed APK only when the interface declares an actual native requirement.
            if (minimum > nativeVersion) {
                runCatching { publishedNativeUpdate(deadline, minimum) }.getOrNull()?.let { return it }
                return Result(false, "A new Android installation is needed. No compatible published APK could be confirmed yet. Check again later.")
            }
            if (!compatible(m)) return Result(false, "Installed interface is newer than the available update.")
            if (current != null && m.optLong("webVersion") < manifest(current).optLong("webVersion"))
                return Result(false, "Keeping the newer installed interface.")
            root.mkdirs()
            val staging = File.createTempFile("stage-", ".tmp", root)
            stage = staging
            check(staging.delete() && staging.mkdir())
            File(staging, "native-web.json").writeBytes(manifestBytes)
            for (name in mime.keys) {
                val limit = if (name.endsWith(".png")) 2 * 1024 * 1024 else 4 * 1024 * 1024
                File(staging, name).writeBytes(fetch(prefix + name, limit, deadline))
            }
            check(File(staging, "index.html").readText().contains("app.js"))
            val target = File(root, sha)
            if (target.exists()) check(target.deleteRecursively())
            check(staging.renameTo(target)) { "Could not activate interface files" }
            check(prefs.edit().putString("active", sha).commit())
            // Retain previous files as a fallback for this session; prune other completed revisions.
            root.listFiles()?.filter { SHA.matches(it.name) && it.name != sha && it.name != current?.name }?.forEach { it.deleteRecursively() }
            return Result(true, "Interface updated.")
        } catch (_: Exception) {
            return Result(false, "Update unavailable. Your installed interface and records are unchanged.")
        } finally { stage?.deleteRecursively() }
    }
}
