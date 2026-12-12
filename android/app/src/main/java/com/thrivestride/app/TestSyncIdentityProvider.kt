package com.thrivestride.app

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.database.Cursor
import android.net.Uri
import android.os.Bundle

// Temporary test-only discovery. Only our two identically signed Android apps
// in the same Android user profile can read an already-enabled private identity.
class TestSyncIdentityProvider : ContentProvider() {
    override fun onCreate() = true

    override fun call(method: String, arg: String?, extras: Bundle?): Bundle? {
        val ctx = context ?: return null
        val caller = callingPackage ?: return null
        if (method != "read" || caller !in packages ||
            ctx.packageManager.checkSignatures(ctx.packageName, caller) != PackageManager.SIGNATURE_MATCH) {
            throw SecurityException("Not an authorized Fuel Forward installation")
        }
        return Bundle().apply { putString("code", ownCode(ctx)) }
    }

    override fun query(uri: Uri, projection: Array<out String>?, selection: String?, selectionArgs: Array<out String>?, sortOrder: String?): Cursor? = null
    override fun getType(uri: Uri): String? = null
    override fun insert(uri: Uri, values: ContentValues?): Uri? = null
    override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = 0
    override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<out String>?): Int = 0

    companion object {
        private val packages = setOf("com.thrivestride.app", "com.thrivestride.app.test")
        private val pattern = Regex("^[a-f0-9]{64}$")
        private fun prefs(ctx: Context) = ctx.getSharedPreferences("temporary_test_sync_identity", Context.MODE_PRIVATE)
        fun ownCode(ctx: Context): String? = prefs(ctx).getString("code", null)?.takeIf { pattern.matches(it) }
        fun remember(ctx: Context, code: String) {
            require(pattern.matches(code))
            prefs(ctx).edit().putString("code", code).apply()
        }
        fun forget(ctx: Context) { prefs(ctx).edit().remove("code").apply() }
        fun discover(ctx: Context): String? {
            ownCode(ctx)?.let { return it }
            val other = packages.firstOrNull { it != ctx.packageName } ?: return null
            if (ctx.packageManager.checkSignatures(ctx.packageName, other) != PackageManager.SIGNATURE_MATCH) return null
            return runCatching {
                ctx.contentResolver.call(Uri.parse("content://$other.test-sync-identity"), "read", null, null)
                    ?.getString("code")?.takeIf { pattern.matches(it) }
            }.getOrNull()
        }
    }
}
