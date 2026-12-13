package com.thrivestride.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.text.format.DateFormat
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.time.LocalDate
import java.util.Date
import java.text.NumberFormat
import java.util.UUID

/** Local snapshots and authenticated shortcuts into the existing food and water logs. */
class FuelForwardWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        update(context, manager, ids, false)
    }
    companion object {
        private const val QUICK_ACTION = "com.thrivestride.app.WIDGET_QUICK_LOG"
        private fun prefs(c: Context) = c.getSharedPreferences("fuel-widget", Context.MODE_PRIVATE)
        @Synchronized private fun key(c: Context): String {
            val p = prefs(c)
            return p.getString("quickKey", null) ?: UUID.randomUUID().toString().also {
                p.edit().putString("quickKey", it).commit()
            }
        }
        fun takeAction(c: Context, incoming: Intent?): String? {
            if (incoming?.action != QUICK_ACTION) return null
            val expected = prefs(c).getString("quickKey", null) ?: return null
            if (incoming.getStringExtra("widgetKey") != expected) return null
            val kind = incoming.getStringExtra("widgetKind")
            incoming.removeExtra("widgetKey")
            incoming.removeExtra("widgetKind")
            incoming.action = null
            return kind?.takeIf { it == "fuel" || it == "water8" }
        }
        private fun shortcut(c: Context, kind: String, code: Int): PendingIntent {
            val intent = Intent(c, MainActivity::class.java)
                .setAction(QUICK_ACTION).putExtra("widgetKey", key(c)).putExtra("widgetKind", kind)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            return PendingIntent.getActivity(c, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
        fun save(c: Context, request: JSONObject) {
            if (request.optString("day") != LocalDate.now().toString()) return
            val snapshot = JSONObject()
            for (key in listOf("day","target","optional","kind","fuel","lean","fuelGoal","leanGoal","steps","stepGoal","water","waterGoal","updated")) {
                if (request.has(key)) snapshot.put(key, request.get(key))
            }
            prefs(c).edit().putString("summary", snapshot.toString()).apply()
            refresh(c)
        }
        fun refresh(c: Context) {
            val manager = AppWidgetManager.getInstance(c)
            update(c, manager, manager.getAppWidgetIds(ComponentName(c, FuelForwardWidget::class.java)), false)
            update(c, manager, manager.getAppWidgetIds(ComponentName(c, FuelForwardTimerWidget::class.java)), true)
        }
        fun update(c: Context, manager: AppWidgetManager, ids: IntArray, tiny: Boolean) {
            if (ids.isNotEmpty()) manager.updateAppWidget(ids, views(c, tiny))
        }
        private fun views(c: Context, tiny: Boolean): RemoteViews {
            val v = RemoteViews(c.packageName, if (tiny) R.layout.fuel_forward_timer else R.layout.fuel_forward_widget)
            val open = PendingIntent.getActivity(c, 712, Intent(c, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val fuel = shortcut(c, "fuel", 713)
            if (tiny) {
                v.setOnClickPendingIntent(R.id.ff_widget_root, fuel)
                v.setOnClickPendingIntent(R.id.ff_widget_clock, fuel)
                v.setOnClickPendingIntent(R.id.ff_widget_next, fuel)
                v.setOnClickPendingIntent(R.id.ff_widget_status, fuel)
            } else {
                v.setOnClickPendingIntent(R.id.ff_widget_summary, open)
                v.setOnClickPendingIntent(R.id.ff_widget_fuel, fuel)
                v.setOnClickPendingIntent(R.id.ff_widget_water, shortcut(c, "water8", 714))
            }
            val s = runCatching { JSONObject(prefs(c).getString("summary", "{}") ?: "{}") }.getOrDefault(JSONObject())
            val now = System.currentTimeMillis()
            val fresh = s.optString("day") == LocalDate.now().toString()
            val target = if (fresh) s.optLong("target", 0L) else 0L
            val optional = fresh && s.optBoolean("optional")
            val time = if (target > 0) DateFormat.getTimeFormat(c).format(Date(target)) else ""
            v.setViewVisibility(R.id.ff_widget_clock, View.GONE)
            v.setViewVisibility(R.id.ff_widget_status, View.VISIBLE)
            val status = when {
                !fresh -> "Tap to fuel"
                target <= 0L -> "Complete"
                optional && now >= target -> "Optional"
                now >= target -> "Due now"
                else -> ""
            }
            v.setTextViewText(R.id.ff_widget_status, status)
            v.setTextViewText(R.id.ff_widget_next, when {
                !fresh -> "Fueling"
                target <= 0L -> "Today"
                tiny -> time
                optional -> "Optional · " + time
                else -> "Next · " + time
            })
            if (target > now) {
                v.setViewVisibility(R.id.ff_widget_status, View.GONE)
                v.setViewVisibility(R.id.ff_widget_clock, View.VISIBLE)
                v.setChronometerCountDown(R.id.ff_widget_clock, true)
                v.setChronometer(R.id.ff_widget_clock, SystemClock.elapsedRealtime() + target - now, null, true)
            }
            if (!tiny) {
                val nf = NumberFormat.getNumberInstance().apply { maximumFractionDigits = 1 }
                val counts = if (fresh) s.optInt("fuel").toString() + "/" + s.optInt("fuelGoal",5) else "—"
                val water = if (fresh) nf.format(s.optDouble("water", 0.0)) + " oz" else "—"
                v.setTextViewText(R.id.ff_widget_fuel, "+ Fuel  " + counts)
                v.setTextViewText(R.id.ff_widget_water, "+8 oz  ·  " + water)
            }
            return v
        }
    }
}

class FuelForwardTimerWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        FuelForwardWidget.update(context, manager, ids, true)
    }
}
