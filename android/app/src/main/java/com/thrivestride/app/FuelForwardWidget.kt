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

/** Local, read-only snapshot. The web app remains the sole owner of food records. */
class FuelForwardWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        for (id in ids) manager.updateAppWidget(id, views(context))
    }

    companion object {
        private fun prefs(c: Context) = c.getSharedPreferences("fuel-widget", Context.MODE_PRIVATE)
        private fun provider(c: Context) = ComponentName(c, FuelForwardWidget::class.java)
        fun save(c: Context, request: JSONObject) {
            val day = request.optString("day")
            if (day != LocalDate.now().toString()) return
            // Keep only the explicitly supported summary fields; never copy food history or account data.
            val snapshot = JSONObject()
            for (key in listOf("day","target","optional","kind","fuel","lean","fuelGoal","leanGoal","steps","stepGoal","water","waterGoal","updated")) {
                if (request.has(key)) snapshot.put(key, request.get(key))
            }
            prefs(c).edit().putString("summary", snapshot.toString()).apply()
            refresh(c)
        }
        fun refresh(c: Context) {
            val manager = AppWidgetManager.getInstance(c)
            val ids = manager.getAppWidgetIds(provider(c))
            if (ids.isNotEmpty()) manager.updateAppWidget(ids, views(c))
        }
        private fun views(c: Context): RemoteViews {
            val v = RemoteViews(c.packageName, R.layout.fuel_forward_widget)
            val open = PendingIntent.getActivity(c, 712, Intent(c, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            v.setOnClickPendingIntent(R.id.ff_widget_root, open)
            val s = runCatching { JSONObject(prefs(c).getString("summary", "{}") ?: "{}") }.getOrDefault(JSONObject())
            val now = System.currentTimeMillis()
            val freshDay = s.optString("day") == LocalDate.now().toString()
            v.setViewVisibility(R.id.ff_widget_clock, View.GONE)
            if (!freshDay) {
                v.setTextViewText(R.id.ff_widget_updated, "")
                v.setTextViewText(R.id.ff_widget_next, "Open app to refresh")
                v.setTextViewText(R.id.ff_widget_meals, "Fuelings —  ·  Lean & Green —")
                v.setTextViewText(R.id.ff_widget_metrics, "Steps —  ·  Water —")
                return v
            }
            val target = s.optLong("target", 0L)
            val optional = s.optBoolean("optional")
            val kind = s.optString("kind", "fueling")
            val label = when {
                target <= 0L -> "Daily meals complete"
                optional && now >= target -> "Still awake? Optional fueling"
                optional -> "Optional at " + DateFormat.getTimeFormat(c).format(Date(target))
                now >= target -> "Fueling due"
                else -> (if (kind == "Lean & Green") "Lean & Green at " else "Next fueling at ") + DateFormat.getTimeFormat(c).format(Date(target))
            }
            v.setTextViewText(R.id.ff_widget_next, label)
            if (target > now) {
                v.setViewVisibility(R.id.ff_widget_clock, View.VISIBLE)
                v.setChronometerCountDown(R.id.ff_widget_clock, true)
                v.setChronometer(R.id.ff_widget_clock, SystemClock.elapsedRealtime() + target - now, null, true)
            }
            val updated = s.optLong("updated", 0L)
            v.setTextViewText(R.id.ff_widget_updated, if (updated > 0) DateFormat.getTimeFormat(c).format(Date(updated)) else "")
            val fuel = s.optInt("fuel", 0)
            val lean = s.optInt("lean", 0)
            v.setTextViewText(R.id.ff_widget_meals, "Fuelings " + fuel + "/" + s.optInt("fuelGoal", 5) + "  ·  L&G " + lean + "/" + s.optInt("leanGoal", 1))
            val nf = NumberFormat.getNumberInstance().apply { maximumFractionDigits = 1 }
            val steps = s.optInt("steps", -1)
            val stepsText = if (steps < 0) "—" else nf.format(steps)
            val water = s.optDouble("water", 0.0)
            v.setTextViewText(R.id.ff_widget_metrics, "Steps " + stepsText + "  ·  Water " + nf.format(water) + " oz")
            return v
        }
    }
}
