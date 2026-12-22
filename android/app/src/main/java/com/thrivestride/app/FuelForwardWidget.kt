package com.thrivestride.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Shader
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
        update(context, manager, ids, false, false)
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
            return kind?.takeIf { it in setOf("fuel","lean","water8","water12","water20","water40","snack","condiment","scan") }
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
            for (key in listOf("day","target","optional","kind","fuel","lean","fuelGoal","leanGoal","steps","stepGoal","water","waterGoal","updated","fuelProgress","fuelState","stepsProgress","stepsState","waterProgress","waterState","challengeProgress","challengeState","overallProgress","overallState","overallSeverity","weight","weightDate","weightTrend","weightSeries","coach")) {
                if (request.has(key)) snapshot.put(key, request.get(key))
            }
            prefs(c).edit().putString("summary", snapshot.toString()).apply()
            refresh(c)
        }
        fun quickWater(c: Context, day: String, oz: Int) {
            val s = JSONObject(prefs(c).getString("summary", null) ?: "{}")
            if (s.optString("day") != day) return
            save(c,s.put("water",s.optDouble("water",0.0)+oz))
        }
        fun quickUpdate(c: Context, day: String, fuel: Int, lean: Int, target: Long, optional: Boolean, kind: String) {
            val prior = JSONObject(prefs(c).getString("summary", null) ?: "{}")
            val s = if (prior.optString("day") == day) prior else JSONObject()
            save(c,s.put("day",day).put("fuel",fuel).put("lean",lean).put("target",target)
                .put("fuelGoal",if (lean >= 2) 4 else 5).put("leanGoal",if (lean >= 2) 2 else 1)
                .put("kind",kind).put("optional",optional).put("updated",System.currentTimeMillis()))
        }
        fun refresh(c: Context) {
            val manager = AppWidgetManager.getInstance(c)
            update(c, manager, manager.getAppWidgetIds(ComponentName(c, FuelForwardWidget::class.java)), false)
            update(c, manager, manager.getAppWidgetIds(ComponentName(c, FuelForwardTimerWidget::class.java)), true)
        }
        fun update(c: Context, manager: AppWidgetManager, ids: IntArray, tiny: Boolean, large: Boolean = false) {
            if (ids.isNotEmpty()) manager.updateAppWidget(ids, views(c, tiny, large))
        }
        private fun meter(progress: Double, state: String, severity: Double? = null): Bitmap {
            val w = 360; val h = 12
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp); val p = Paint(Paint.ANTI_ALIAS_FLAG)
            p.color = Color.parseColor("#48585B")
            canvas.drawRoundRect(0f, 0f, w.toFloat(), h.toFloat(), 6f, 6f, p)
            if (state == "neutral") return bmp
            val green = Color.parseColor("#70BD79")
            val color = if (severity != null && severity.isFinite()) {
                val stops = listOf(0.0 to intArrayOf(112,189,121), .46 to intArrayOf(239,196,83), .75 to intArrayOf(239,151,79), 1.0 to intArrayOf(238,128,120))
                val v = severity.coerceIn(0.0,1.0)
                val i = (1 until stops.size).firstOrNull { v <= stops[it].first } ?: stops.lastIndex
                val (lo, a) = stops[i-1]; val (hi, b) = stops[i]
                val f = (v-lo)/(hi-lo)
                Color.rgb((a[0]+(b[0]-a[0])*f).toInt(),(a[1]+(b[1]-a[1])*f).toInt(),(a[2]+(b[2]-a[2])*f).toInt())
            } else when(state) { "yellow" -> Color.parseColor("#EFC453"); "red" -> Color.parseColor("#EE8078"); else -> green }
            val width = (w * progress.coerceIn(0.0,100.0) / 100.0).toFloat().let { if (state == "green") it else maxOf(8f,it) }
            if (width > 0) {
                p.shader = LinearGradient(0f,0f,width,0f,green,color,Shader.TileMode.CLAMP)
                canvas.drawRoundRect(0f,0f,width,h.toFloat(),6f,6f,p)
            }
            return bmp
        }
        private fun weightGraph(s: JSONObject): Bitmap {
            val w = 360; val h = 44
            val bmp = Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)
            val a = s.optJSONArray("weightSeries") ?: return bmp
            val values = (0 until a.length()).map { a.optDouble(it,Double.NaN) }.filter { it.isFinite() }
            if(values.size < 2) return bmp
            val lo = values.minOrNull() ?: return bmp
            val hi = values.maxOrNull() ?: return bmp
            val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#A8E4A8"); strokeWidth = 2.5f; strokeCap = Paint.Cap.ROUND }
            fun y(v: Double) = if(hi==lo) h/2f else (h-4f-((v-lo)/(hi-lo)*(h-8)).toFloat())
            for(i in 1 until values.size) canvas.drawLine((i-1)*(w-6f)/(values.size-1)+3f,y(values[i-1]),i*(w-6f)/(values.size-1)+3f,y(values[i]),p)
            return bmp
        }
        private fun views(c: Context, tiny: Boolean, large: Boolean): RemoteViews {
            val v = RemoteViews(c.packageName, if (tiny) R.layout.fuel_forward_timer else if (large) R.layout.fuel_forward_dashboard else R.layout.fuel_forward_widget)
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
                v.setOnClickPendingIntent(R.id.ff_widget_lean, shortcut(c, "lean", 715))
                if (large) {
                    for ((id,action,code) in listOf(Triple(R.id.ff_widget_lean,"lean",715),Triple(R.id.ff_widget_water12,"water12",716),Triple(R.id.ff_widget_water20,"water20",717),Triple(R.id.ff_widget_water40,"water40",718),Triple(R.id.ff_widget_snack,"snack",719),Triple(R.id.ff_widget_condiment,"condiment",720),Triple(R.id.ff_widget_scan,"scan",721))) {
                        v.setOnClickPendingIntent(id, shortcut(c,action,code))
                    }
                }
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
                tiny || !large -> if (optional) "Opt. " + time else time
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
                v.setTextViewText(R.id.ff_widget_fuel, if (large) "+ Fuel  " + counts else "Fueling\n" + counts)
                v.setTextViewText(R.id.ff_widget_water, "+8 oz")
                val steps = if (fresh && s.optInt("steps",-1)>=0) nf.format(s.optInt("steps")) else "—"
                if (large) {
                v.setTextViewText(R.id.ff_widget_fuel_label, "Fuel  " + counts + (if(fresh) "  ·  L&G " + s.optInt("lean") + "/" + s.optInt("leanGoal",1) else ""))
                v.setTextViewText(R.id.ff_widget_steps_label, "Steps  " + steps)
                v.setTextViewText(R.id.ff_widget_water_label, "Water  " + water)
                for ((id,field) in listOf(R.id.ff_widget_fuel_meter to "fuel", R.id.ff_widget_steps_meter to "steps", R.id.ff_widget_water_meter to "water")) {
                    v.setImageViewBitmap(id,meter(if(fresh) s.optDouble(field+"Progress",0.0) else 0.0,if(fresh) s.optString(field+"State","neutral") else "neutral",if(fresh && field=="overall") s.optDouble("overallSeverity",Double.NaN) else null))
                }
                } else {
                    v.setImageViewBitmap(R.id.ff_widget_fuel_meter,meter(if(fresh) s.optDouble("fuelProgress",0.0) else 0.0,if(fresh) s.optString("fuelState","neutral") else "neutral"))
                }
                if (large) {
                    for ((id,field) in listOf(R.id.ff_widget_challenge_meter to "challenge", R.id.ff_widget_overall_meter to "overall")) {
                        v.setImageViewBitmap(id,meter(if(fresh) s.optDouble(field+"Progress",0.0) else 0.0,if(fresh) s.optString(field+"State","neutral") else "neutral",if(fresh && field=="overall") s.optDouble("overallSeverity",Double.NaN) else null))
                    }
                    val weight = s.optDouble("weight",Double.NaN)
                    val trend = s.optString("weightTrend","").removePrefix("Weight: ").trim()
                    v.setTextViewText(R.id.ff_widget_weight, if(weight.isFinite()) nf.format(weight)+" lb"+(if(trend.isNotEmpty()&&!trend.startsWith(nf.format(weight))) " · "+trend else "") else "Weight —")
                    v.setImageViewBitmap(R.id.ff_widget_weight_graph,weightGraph(s))
                    val coach = s.optJSONArray("coach")
                    v.setTextViewText(R.id.ff_widget_coach, if(fresh && coach!=null) (0 until coach.length()).joinToString("\n") { coach.optString(it) } else "Open app to refresh coaching.")
                }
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

class FuelForwardDashboardWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        FuelForwardWidget.update(context, manager, ids, false, true)
    }
}
