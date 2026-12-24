package com.thrivestride.app

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.TaskCompletionSource
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId
import java.util.UUID

internal object QuickTiming {
    fun waterAmount(oz: Int) = oz == 8 || oz == 12 || oz == 20 || oz == 40
    fun snackInterval(calories: Double, grams: Double, protein: Double): Int {
        val strength = maxOf(calories / 110, grams / 15, protein / 10)
        return when { strength >= 1 -> 150; strength >= 0.65 -> 90; else -> 0 }
    }
    fun next(time: Long, minute: Int, second: Int, exact: Boolean): Long {
        if (exact) return time + 150 * 60000L
        val offset = (minute % 30) * 60000L + second * 1000L + time % 1000L
        return time + 150 * 60000L - offset + if (offset > 900000L) 1800000L else 0L
    }
    fun allowed(kind: String, fuel: Int, lean: Int): Boolean = when(kind) {
        "fuel" -> lean < 2 && (fuel < 5 || lean == 1) || lean == 2 && fuel < 4
        "lean" -> lean < 2 && (fuel < 5 || lean == 0)
        else -> false
    }
}

// Calls are serialized on the phone main looper. Persist the event and the
// corresponding timer together before confirming a tap to either device.
internal object QuickMeals {
    private fun prefs(c: Context) = c.getSharedPreferences("quick-meals-v1", Context.MODE_PRIVATE)
    private fun state(c: Context) = JSONObject(prefs(c).getString("state", null) ?: "{}")
    private fun save(c: Context, s: JSONObject) = prefs(c).edit().putString("state", s.toString()).commit()
    // A phone installation survives timer changes, but never a reset or reinstall.
    fun phoneKey(c: Context): String {
        val p = prefs(c)
        return p.getString("phoneKey",null) ?: UUID.randomUUID().toString().also {
            check(p.edit().putString("phoneKey",it).commit())
        }
    }
    var wake: (() -> Unit)? = null
    fun pending(c: Context): JSONArray = state(c).optJSONArray("events") ?: JSONArray()
    fun hasPending(c: Context) = pending(c).length() > 0
    // Share only the aggregate gauge. Refresh a stable score at most every 15 minutes.
    fun coaching(c: Context, m: JSONObject) {
        val progress = m.optDouble("overallProgress",0.0).toInt().coerceIn(0,100)
        val severity = (100*m.optDouble("overallSeverity",0.0)).toInt().coerceIn(0,100)
        val status = m.optString("overallState")
        val time = System.currentTimeMillis()
        val key = "$status/$progress/$severity"
        val p = prefs(c)
        if (key==p.getString("gauge",null) && time-p.getLong("sent",0) in 0L..899999L) return
        runCatching {
            val req = PutDataMapRequest.create("/ff/v1/coach")
            req.dataMap.putLong("time",time)
            req.dataMap.putInt("progress",progress)
            req.dataMap.putInt("severity",severity)
            req.dataMap.putString("status",status)
            Wearable.getDataClient(c).putDataItem(req.asPutDataRequest()).addOnSuccessListener {
                p.edit().putString("gauge",key).putLong("sent",time).apply()
            }
        }
    }
    fun acceptSchedule(c: Context, m: JSONObject) {
        if (hasPending(c)) { wake?.invoke(); return }
        val plan = m.optJSONObject("quickPlan") ?: return
        val s = state(c)
        val changed = s.optJSONObject("plan")?.toString() != plan.toString() ||
            s.optJSONObject("alarm")?.optLong("target") != m.optLong("target")
        if (changed) s.put("token", UUID.randomUUID().toString())
        if (s.optJSONObject("alarm")?.optJSONArray("watchSnacks")?.toString() != m.optJSONArray("watchSnacks")?.toString())
            s.put("favoritesVersion",UUID.randomUUID().toString())
        s.put("plan", plan).put("alarm", m)
        val updateWatch = changed || !s.has("sentActionsV3")
        s.put("sentActionsV3",true)
        if (changed || prefs(c).getString("state", null) != s.toString()) save(c,s)
        FuelAlarms.sync(c,m)
        if (updateWatch) publish(c,s)
    }
    fun acknowledge(c: Context, id: String) {
        val s = state(c)
        val a = s.optJSONArray("events") ?: return
        if (a.length() == 0 || a.optJSONObject(a.length()-1)?.optString("id") != id) {
            wake?.invoke()
            return
        }
        s.remove("events")
        save(c,s)
    }
    fun restore(c: Context) {
        val s = state(c)
        if (hasPending(c)) s.optJSONObject("alarm")?.let { FuelAlarms.sync(c,it) }
        publish(c,s)
        runCatching { WatchFuel.restore(c.applicationContext) }
    }
    fun token(c: Context) = state(c).optString("token","")
    private fun publish(c: Context, s: JSONObject) {
        val alarm = s.optJSONObject("alarm") ?: return
        runCatching {
            val req = PutDataMapRequest.create("/ff/v1/timer")
            req.dataMap.putInt("actionsVersion", 3)
            req.dataMap.putString("phone",phoneKey(c))
            req.dataMap.putLong("target", alarm.optLong("target"))
            req.dataMap.putString("token", s.getString("token"))
            req.dataMap.putBoolean("optional",alarm.optString("kind") == "optional")
            req.dataMap.putLong("fallback",alarm.optLong("fallbackTarget"))
            Wearable.getDataClient(c).putDataItem(req.asPutDataRequest().setUrgent())
        }
    }
    // Send only the display fields to the paired watch. Keep the nutritional
    // snapshot on the phone and check its revision before resolving a selection.
    private fun favorites(s: JSONObject, start: Int): String {
        val foods = s.getJSONObject("alarm").optJSONArray("watchSnacks") ?: return "Open phone app"
        require(start in 0..foods.length())
        val page = JSONArray()
        for (i in start until minOf(start+16,foods.length())) {
            val f = foods.getJSONObject(i)
            page.put(JSONObject().put("name",f.getString("name").take(220))
                .put("serving",f.optString("serving").take(120)).put("index",i))
        }
        return JSONObject().put("items",page).put("total",foods.length())
            .put("revision",s.getString("favoritesVersion")).toString()
    }

    // Keep reminders up to date while the WebView is asleep. Mirror the phone's
    // 30-minute grouping and let the normal scheduler reconcile on import.
    private fun applySnackTiming(s: JSONObject, food: JSONObject, qty: Double, at: Long): Boolean {
        val alarm = s.getJSONObject("alarm")
        val group = alarm.optJSONArray("recentSnacks") ?: JSONArray()
        group.put(JSONObject(food.toString()).put("quantity",qty).put("time",at))
        var started = 0L
        var calories = 0.0; var grams = 0.0; var protein = 0.0
        val last = s.getJSONObject("plan").optLong("last")
        for (i in 0 until group.length()) {
            val e = group.getJSONObject(i)
            val time = e.optLong("time")
            if (time !in last..at) continue
            fun n(key: String) = e.optDouble(key,0.0).coerceAtLeast(0.0)
            val g = n("grams"); val p = n("protein"); val q = e.optDouble("quantity",1.0)
            val kcal = if (e.isNull("calories")) 4*(g+p)+9*n("fat") else n("calories")
            if (kcal==0.0 && g==0.0 && p==0.0) {
                if (i==group.length()-1) return false
                continue
            }
            if (time-started > 1800000L) {
                started=time
                calories=0.0; grams=0.0; protein=0.0
            }
            grams += g*q; protein += p*q; calories += kcal*q
        }
        alarm.put("recentSnacks",group)
        val interval = QuickTiming.snackInterval(calories,grams,protein)
        val target = at + interval*60000L
        if (interval == 0 || target <= alarm.optLong("target")) return false
        alarm.put("target",target)
        s.put("token",UUID.randomUUID().toString())
        return true
    }

    private fun extra(c: Context, s: JSONObject, data: JSONObject, at: Long): String {
        val id = data.getString("id")
        require(UUID.fromString(id).toString()==id && id!=s.optString("token"))
        val recent = s.optJSONArray("recentExtras") ?: JSONArray()
        if ((0 until recent.length()).any { recent.optString(it)==id }) return "Saved"
        val events = s.optJSONArray("events") ?: JSONArray()
        if ((0 until events.length()).any { events.getJSONObject(it).optString("id")==id }) return "Saved"
        val zone = ZoneId.systemDefault()
        val day = Instant.ofEpochMilli(at).atZone(zone).toLocalDate().toString()
        val kind = data.getString("kind")
        val event = JSONObject().put("type",kind).put("id",id).put("day",day)
            .put("localDate",day).put("zone",zone.id).put("time",at)
        var adjusted = false
        if (kind == "water") {
            val oz = data.get("oz") as? Int ?: 0
            require(QuickTiming.waterAmount(oz))
            event.put("oz",oz)
        } else {
            val alarm = s.getJSONObject("alarm")
            if (data.getString("revision") != s.getString("favoritesVersion")) return "Favorites changed. Retry"
            val item = alarm.getJSONArray("watchSnacks").getJSONObject(data.getInt("index"))
            val quarters = data.getInt("quarters")
            require(quarters in 1..400)
            val qty = quarters/4.0
            val plan = s.getJSONObject("plan")
            if (plan.optBoolean("carry") && day==plan.optString("local") &&
                at-plan.optLong("last") in 0L until 14400000L) event.put("day",plan.getString("day"))
            event.put("food",item).put("quantity",qty)
            adjusted = applySnackTiming(s,item,qty,at)
        }
        recent.put(id)
        while (recent.length()>128) recent.remove(0)
        s.put("events",events.put(event)).put("recentExtras",recent)
        if (!save(c,s)) return "Save failed. Check phone"
        if (kind=="water") runCatching { FuelForwardWidget.quickWater(c,day,event.getInt("oz")) }
        if (adjusted) {
            FuelAlarms.sync(c,s.getJSONObject("alarm"))
            publish(c,s)
        }
        wake?.invoke()
        return "Saved"
    }

    fun watch(c: Context, data: JSONObject, at: Long): String {
        val kind = data.getString("kind")
        val token = data.getString("token")
        if (kind=="fuel" || kind=="lean") return log(c,kind,token,at=at)
        val s = state(c)
        if (token.isBlank() || token!=s.optString("token")) {
            publish(c,s)
            return "Timer changed. Retry"
        }
        return when (kind) {
            "favorites" -> favorites(s,data.optInt("start",0))
            "water","snack" -> extra(c,s,data,at)
            else -> "Unknown action"
        }
    }

    // A null result leaves the tap on the watch for retry. A successful
    // receipt is committed in the same transaction as the pending phone event.
    fun fueling(c: Context, tap: FuelTap): String? {
        val s = state(c)
        if (!s.has("plan") || !s.has("alarm")) return null
        if (tap.partner.isNotEmpty() && tap.partner!=PartnerLink.current(c))
            return "Partner changed. Check phone"
        val result = log(c,"fuel",s.getString("token"),at=tap.time,tap=tap)
        if (result=="Saved" && tap.partner.isNotEmpty()) PartnerLink.schedule(c,tap)
        return if (result.startsWith("Save failed")) null else result
    }

    fun log(c: Context, kind: String, token: String, reminder: Long? = null,
            at: Long = System.currentTimeMillis(), tap: FuelTap? = null): String {
        val s = state(c)
        val result = prepare(s,kind,token,reminder,at,tap,System.currentTimeMillis())
        if (result=="Replay") return "Saved"
        if (result.startsWith("Timer changed")) publish(c,s)
        if (result!="History" && result!="New") return result
        if (!save(c,s)) return "Save failed. Check phone"
        if (result=="New") {
            val alarm = s.getJSONObject("alarm")
            val plan = s.getJSONObject("plan")
            val fuel = plan.getInt("fuel")
            val lean = plan.getInt("lean")
            val label = alarm.getString("kind")
            FuelAlarms.sync(c,alarm)
            FuelForwardWidget.quickUpdate(c,plan.getString("local"),fuel,lean,
                if(lean>=2 && fuel>=4) 0L else alarm.getLong("target"),label=="optional",label)
            publish(c,s)
        }
        wake?.invoke()
        return "Saved"
    }

    // Only mutate a private snapshot. The caller commits the log, replay ID
    // and schedule together before updating the widget or replying.
    fun prepare(s: JSONObject, kind: String, token: String, reminder: Long?,
                now: Long, tap: FuelTap?, received: Long): String {
        if (tap!=null) {
            val recent = s.optJSONArray("watchFuelIds") ?: JSONArray()
            if ((0 until recent.length()).any { recent.optString(it)==tap.id }) return "Replay"
            if (!WatchFuel.validTime(tap.time,received)) return "Check date on phone"
        }
        val plan = s.optJSONObject("plan") ?: return "Open Fuel Forward on phone"
        val alarm = s.getJSONObject("alarm")
        if (token.isBlank() || token != s.optString("token")) {
            return "Timer changed. Check phone"
        }
        if (reminder != null && (reminder != alarm.optLong("target") &&
                    reminder != alarm.optLong("fallbackTarget") || now !in (reminder-16*60000L)..(reminder+40*60000L)))
            return "Reminder expired"
        val zone = tap?.zone ?: ZoneId.systemDefault()
        val local = Instant.ofEpochMilli(now).atZone(zone)
        val date = local.toLocalDate()
        val last = plan.optLong("last")
        val history = alarm.optJSONObject("mealHistory") ?: JSONObject()
        val times = history.keys().asSequence().flatMap { key ->
            val meals = history.getJSONArray(key)
            (0 until meals.length()).asSequence().map { meals.getJSONObject(it).optLong("time") }
        }.toList()
        if ((tap==null && now-last<60000L) || WatchFuel.duplicate(now,times+last))
            return "Already logged. Check phone"
        if (tap!=null && tap.partner.isNotEmpty() && history.keys().asSequence().any { key ->
                val list=history.getJSONArray(key)
                (0 until list.length()).any { i ->
                    val entry=list.getJSONObject(i)
                    entry.optString("type")=="fuel" && kotlin.math.abs(entry.optLong("time")-now)<600000L
                }
            }) return "Fueling within 10 min"
        val carry = now-last in 0L until 14400000L && plan.optBoolean("carry") && date.toString() == plan.optString("local")
        val same = date.toString() == plan.optString("day") || carry
        val day = if (same) plan.getString("day") else date.toString()
        val meals = history.optJSONArray(day) ?: JSONArray()
        fun count(type: String) = (0 until meals.length()).count { meals.getJSONObject(it).optString("type")==type }
        var fuel = if (same) plan.optInt("fuel") else count("fuel")
        var lean = if (same) plan.optInt("lean") else count("lean")
        if (!QuickTiming.allowed(kind,fuel,lean)) return "Confirm extra meal on phone"
        val events = s.optJSONArray("events") ?: JSONArray()
        val event = JSONObject().put("id",tap?.id ?: token).put("day",day).put("time",now)
            .put("zone",zone.id).put("localDate",date.toString()).put("type",kind)
        if (tap!=null && tap.partner.isNotEmpty()) event.put("partner",tap.partner)
        s.put("events",events.put(event))
        history.put(day,meals.put(JSONObject().put("time",now).put("type",kind)))
        alarm.put("mealHistory",history)
        if (tap!=null) {
            val recent = s.optJSONArray("watchFuelIds") ?: JSONArray()
            recent.put(tap.id)
            while (recent.length()>128) recent.remove(0)
            s.put("watchFuelIds",recent)
        }
        if (kind == "fuel") fuel++ else lean++
        // Import an older tap into history without replacing a newer countdown.
        if (tap!=null && (now<last || (!same && day<plan.optString("day")))) {
            if (same) plan.put("fuel",fuel)
            return "History"
        }
        val optional = fuel >= 5 && lean == 1
        val complete = lean >= 2 && fuel >= 4
        val morning = date.plusDays(1).atStartOfDay().plusMinutes(plan.getLong("first")).atZone(zone).toInstant().toEpochMilli()
        val target = if (complete) morning else QuickTiming.next(now,local.minute,local.second,plan.optBoolean("exact"))
        val label = when { complete -> "meal"; optional -> "optional"; fuel >= 5 -> "Lean & Green"; lean > 0 -> "fueling"; else -> "meal" }
        alarm.remove("recentSnacks")
        alarm.put("target",target).put("kind",label).put("fallbackTarget",if (optional) morning else 0L)
            .put("checkin","").put("fallbackCheckin","")
        plan.put("fuel",fuel).put("lean",lean).put("day",day).put("last",now).put("local",date.toString())
            .put("carry",carry && !complete && !optional)
        s.put("token",UUID.randomUUID().toString())
        return "New"
    }
}

class WatchRequests : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        val main = Handler(Looper.getMainLooper())
        for (event in events) if (event.type==DataEvent.TYPE_CHANGED) {
            val process = WatchFuel.receive(applicationContext,event.dataItem) ?: continue
            main.post { process() }
        }
    }

    override fun onRequest(nodeId: String, path: String, request: ByteArray): Task<ByteArray> {
        val task = TaskCompletionSource<ByteArray>()
        Handler(Looper.getMainLooper()).post {
            val result = runCatching {
                require(path == "/ff/v1/log" && request.size in 1..512)
                val data = JSONObject(String(request,Charsets.UTF_8))
                val whenSent = data.getLong("time")
                require(whenSent in (System.currentTimeMillis()-60000L)..(System.currentTimeMillis()+60000L))
                QuickMeals.watch(applicationContext,data,whenSent)
            }.getOrDefault("Check phone")
            task.setResult(result.toByteArray())
        }
        return task.task
    }
}
