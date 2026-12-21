package com.thrivestride.app

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import org.json.JSONObject

/** Local alarms only: no food log or notification content leaves the device. */
internal object FuelAlarms {
    private const val CHANNEL = "fuel_due_v1"
    private const val NOTICE = 715
    const val QUICK = "com.thrivestride.app.QUICK_MEAL"
    private const val MINUTE = 60_000L
    private const val FIRE = "com.thrivestride.app.FUEL_ALARM"
    private const val SNOOZE = "com.thrivestride.app.FUEL_SNOOZE"
    private fun prefs(c: Context) = c.getSharedPreferences("fuel-alarms", Context.MODE_PRIVATE)
    private fun manager(c: Context) = c.getSystemService(AlarmManager::class.java)
    private fun notifications(c: Context) = c.getSystemService(NotificationManager::class.java)
    fun exact(c: Context): Boolean = Build.VERSION.SDK_INT < 31 || manager(c).canScheduleExactAlarms()
    private fun channel(c: Context) {
        val ch = NotificationChannel(CHANNEL, "Fueling reminders", NotificationManager.IMPORTANCE_HIGH)
        // Audio and vibration are handled per reminder, using the user's local choices.
        ch.setSound(null, null); ch.enableVibration(false)
        notifications(c).createNotificationChannel(ch)
    }
    fun status(c: Context): JSONObject {
        channel(c)
        return JSONObject().put("type", "fuelAlarmStatus").put("allowed", notifications(c).areNotificationsEnabled())
            .put("exact", exact(c))
    }
    private fun pending(c: Context, stage: Int, target: Long): PendingIntent =
        PendingIntent.getBroadcast(c, 900 + stage, Intent(c, FuelAlarmReceiver::class.java)
            .setAction(FIRE).putExtra("stage", stage).putExtra("target", target),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun cancel(c: Context) {
        for (i in 0..3) manager(c).cancel(pending(c, i, 0L))
    }
    private fun schedule(c: Context, stage: Int, target: Long, at: Long) {
        val alarm = manager(c)
        val p = pending(c, stage, target)
        val whenAt = maxOf(at, System.currentTimeMillis() + 500)
        try {
            if (exact(c)) alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenAt, p)
            else alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenAt, p)
        } catch (_: SecurityException) {
            alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenAt, p)
        }
    }
    fun sync(c: Context, message: JSONObject) {
        val now = System.currentTimeMillis()
        val target = message.optLong("target", 0L)
        if (target <= 0 || target > now + 48 * 60 * MINUTE || target < now - 40 * MINUTE) return
        val p = prefs(c)
        val kind = message.optString("kind", "meal").take(40)
        if (kind == "optional" && p.getLong("lastOptional", 0L) == target) return
        val changed = p.getLong("target", 0L) != target || p.getString("kind", "meal") != kind
        val edit = p.edit().putLong("target", target)
            .putString("kind", kind)
            .putString("checkin", message.optString("checkin", "").take(600))
            .putString("fallbackCheckin", message.optString("fallbackCheckin", "").take(600))
            .putLong("fallbackTarget", message.optLong("fallbackTarget", 0L))
            .putBoolean("sound", message.optBoolean("sound", true))
            .putBoolean("vibrate", message.optBoolean("vibrate", true))
            .putInt("volume", message.optInt("volume", 80).coerceIn(10, 100))
        if (changed) {
            edit.putInt("delivered", 0).putLong("snooze", 0L)
            notifications(c).cancel(NOTICE)
        }
        edit.apply()
        if (changed) restore(c)
    }
    fun isOptional(c: Context): Boolean = prefs(c).getString("kind", "meal") == "optional"
    private fun advanceOptional(c: Context, target: Long) {
        val p = prefs(c)
        val fallback = p.getLong("fallbackTarget", 0L)
        p.edit().putLong("lastOptional", target).putLong("target", fallback)
            .putString("kind", "meal").putString("checkin", p.getString("fallbackCheckin", "") ?: "").putInt("delivered", 0).putLong("snooze", 0L).apply()
        restore(c)
    }
    fun restore(c: Context) {
        cancel(c)
        val p = prefs(c)
        val target = p.getLong("target", 0)
        val now = System.currentTimeMillis()
        if (target <= 0) return
        if (isOptional(c)) {
            if (now > target + 40 * MINUTE) { advanceOptional(c, target); return }
            if (p.getInt("delivered", 0) and 4 == 0) schedule(c, 2, target, target)
            return
        }
        if (now > target + 40 * MINUTE) return
        val mask = p.getInt("delivered", 0)
        val snooze = p.getLong("snooze", 0)
        if (snooze > 0) {
            if (mask and 8 == 0 && snooze <= target + 40 * MINUTE) schedule(c, 3, target, snooze)
            return
        }
        val times = longArrayOf(target - 15 * MINUTE, target, target + 10 * MINUTE)
        // If opening the app late, send only the latest relevant stage.
        val latest = times.indexOfLast { it <= now }
        for (i in times.indices) {
            if (i < latest || mask and (1 shl i) != 0) continue
            schedule(c, i, target, times[i])
        }
    }
    fun snooze(c: Context, target: Long) {
        val p = prefs(c)
        if (target != p.getLong("target", 0)) return
        val until = System.currentTimeMillis() + 10 * MINUTE
        notifications(c).cancel(NOTICE)
        p.edit().putLong("snooze", until).putInt("delivered", 7).apply()
        restore(c)
    }
    fun fire(c: Context, target: Long, stage: Int): Boolean {
        val p = prefs(c)
        val now = System.currentTimeMillis()
        if (stage !in 0..3 || target != p.getLong("target", 0)) return false
        val optional = isOptional(c)
        if (optional && now > target + 40 * MINUTE) { advanceOptional(c, target); return false }
        if (now > target + 40 * MINUTE) return false
        if (optional && stage != 2) return false
        if (stage == 0 && now >= target || stage == 1 && now >= target + 10 * MINUTE) return false
        if (stage != 3 && p.getLong("snooze", 0) > 0) return false
        val bit = 1 shl stage
        val mask = p.getInt("delivered", 0)
        if (mask and bit != 0) return false
        p.edit().putInt("delivered", mask or bit).apply()
        if (optional) advanceOptional(c, target)
        channel(c)
        if (!notifications(c).areNotificationsEnabled()) return false
        if (notifications(c).getNotificationChannel(CHANNEL)?.importance == NotificationManager.IMPORTANCE_NONE) return false
        val strong = stage != 0
        val kind = p.getString("kind", "meal") ?: "meal"
        val open = PendingIntent.getActivity(c, 980, Intent(c, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val snooze = PendingIntent.getBroadcast(c, 981, Intent(c, FuelAlarmReceiver::class.java)
            .setAction(SNOOZE).setData(android.net.Uri.parse("ffquick://snooze/$target")).putExtra("target", target), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val base = if (optional) "Consider another fueling if you expect to stay awake." else if (strong) "Your next $kind is due." else "Your next $kind is due in about 15 minutes."
        val checkin = if (strong && !optional) p.getString("checkin", "").orEmpty() else ""
        val text = listOf(base, checkin).filter { it.isNotBlank() }.joinToString(" ")
        val token = QuickMeals.token(c)
        fun quick(kind: String) = PendingIntent.getBroadcast(c, 982, Intent(c, FuelAlarmReceiver::class.java)
            .setAction(QUICK).setData(android.net.Uri.parse("ffquick://meal/$token/$target/$kind"))
            .putExtra("kind",kind).putExtra("target",target).putExtra("token",token), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(c, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(if (optional) "Still awake?" else if (strong) "Time to fuel!" else "Fueling coming up")
            .setContentText(text).setStyle(Notification.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setCategory(Notification.CATEGORY_REMINDER)
            .apply {
                if (token.isNotBlank()) {
                    addAction(Notification.Action.Builder(null, "Log Fueling", quick("fuel")).build())
                    if (!optional) addAction(Notification.Action.Builder(null, "Lean & Green", quick("lean")).build())
                }
            }
            .apply { if (!optional) addAction(Notification.Action.Builder(null, "Snooze 10 min", snooze).build()) }
            .build()
        try { notifications(c).notify(NOTICE, n) } catch (_: SecurityException) { return false }
        return true
    }
    fun signal(c: Context, strong: Boolean, done: () -> Unit) {
        val p = prefs(c)
        val audio = c.getSystemService(AudioManager::class.java)
        // Respect silent mode and Do Not Disturb instead of overriding device settings.
        if (notifications(c).currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL ||
            audio.ringerMode == AudioManager.RINGER_MODE_SILENT) { done(); return }
        if (p.getBoolean("vibrate", true)) runCatching {
            val pattern = if (strong) longArrayOf(0, 500, 200, 500, 200, 700) else longArrayOf(0, 200, 100, 200)
            @Suppress("DEPRECATION")
            (c.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator).vibrate(VibrationEffect.createWaveform(pattern, -1))
        }
        if (!p.getBoolean("sound", true) || audio.ringerMode != AudioManager.RINGER_MODE_NORMAL) { done(); return }
        val tone = runCatching {
            val uri = RingtoneManager.getDefaultUri(if (strong) RingtoneManager.TYPE_ALARM else RingtoneManager.TYPE_NOTIFICATION)
            RingtoneManager.getRingtone(c, uri)?.apply {
                audioAttributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
                volume = p.getInt("volume", 80).coerceIn(10, 100) / 100f
                isLooping = false
                play()
            }
        }.getOrNull()
        if (tone == null) { done(); return }
        Handler(Looper.getMainLooper()).postDelayed({ runCatching { tone.stop() }; done() }, if (strong) 4500L else 1200L)
    }
    fun isFire(intent: Intent) = intent.action == FIRE
    fun isSnooze(intent: Intent) = intent.action == SNOOZE
}

class FuelAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val c = context.applicationContext
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            QuickMeals.restore(c)
            FuelAlarms.restore(c); return
        }
        val target = intent.getLongExtra("target", 0)
        if (intent.action == FuelAlarms.QUICK) {
            val result = QuickMeals.log(c,intent.getStringExtra("kind").orEmpty(),intent.getStringExtra("token").orEmpty(),target)
            if (result != "Saved") android.widget.Toast.makeText(c,result,android.widget.Toast.LENGTH_SHORT).show()
            return
        }
        if (FuelAlarms.isSnooze(intent)) { FuelAlarms.snooze(c, target); return }
        if (!FuelAlarms.isFire(intent)) return
        FuelForwardWidget.refresh(c)
        val stage = intent.getIntExtra("stage", -1)
        val optional = FuelAlarms.isOptional(c)
        if (!FuelAlarms.fire(c, target, stage) || optional) return
        val pending = goAsync()
        try { FuelAlarms.signal(c, stage != 0) { pending.finish() } } catch (_: Exception) { pending.finish() }
    }
}
