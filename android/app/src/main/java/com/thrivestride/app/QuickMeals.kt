package com.thrivestride.app

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.TaskCompletionSource
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId
import java.util.UUID

internal object QuickTiming {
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
    var wake: (() -> Unit)? = null
    fun pending(c: Context): JSONArray = state(c).optJSONArray("events") ?: JSONArray()
    fun hasPending(c: Context) = pending(c).length() > 0
    fun acceptSchedule(c: Context, m: JSONObject) {
        if (hasPending(c)) { wake?.invoke(); return }
        val plan = m.optJSONObject("quickPlan") ?: return
        val s = state(c)
        val changed = s.optJSONObject("plan")?.toString() != plan.toString() ||
            s.optJSONObject("alarm")?.optLong("target") != m.optLong("target")
        if (changed) s.put("token", UUID.randomUUID().toString())
        s.put("plan", plan).put("alarm", m)
        if (changed || prefs(c).getString("state", null) != s.toString()) save(c,s)
        FuelAlarms.sync(c,m)
        if (changed) publish(c,s)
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
    }
    fun token(c: Context) = state(c).optString("token","")
    private fun publish(c: Context, s: JSONObject) {
        val alarm = s.optJSONObject("alarm") ?: return
        runCatching {
            val req = PutDataMapRequest.create("/ff/v1/timer")
            req.dataMap.putLong("target", alarm.optLong("target"))
            req.dataMap.putString("token", s.getString("token"))
            req.dataMap.putBoolean("optional",alarm.optString("kind") == "optional")
            req.dataMap.putLong("fallback",alarm.optLong("fallbackTarget"))
            Wearable.getDataClient(c).putDataItem(req.asPutDataRequest().setUrgent())
        }
    }
    fun log(c: Context, kind: String, token: String, reminder: Long? = null): String {
        val s = state(c)
        val now = System.currentTimeMillis()
        val plan = s.optJSONObject("plan") ?: return "Open Fuel Forward on phone"
        val alarm = s.getJSONObject("alarm")
        if (token.isBlank() || token != s.optString("token")) {
            publish(c,s)
            return "Timer changed. Check phone"
        }
        if (reminder != null && (reminder != alarm.optLong("target") &&
                    reminder != alarm.optLong("fallbackTarget") || now !in (reminder-16*60000L)..(reminder+40*60000L)))
            return "Reminder expired"
        val zone = ZoneId.systemDefault()
        val local = Instant.ofEpochMilli(now).atZone(zone)
        val date = local.toLocalDate()
        val last = plan.optLong("last")
        if (now - last < 60000L) return "Already logged. Check phone"
        val carry = now-last < 14400000L && plan.optBoolean("carry") && date.toString() == plan.optString("local")
        val same = date.toString() == plan.optString("day") || carry
        val day = if (same) plan.getString("day") else date.toString()
        var fuel = if (same) plan.optInt("fuel") else 0
        var lean = if (same) plan.optInt("lean") else 0
        if (!QuickTiming.allowed(kind,fuel,lean)) return "Confirm extra meal on phone"
        if (kind == "fuel") fuel++ else lean++
        val optional = fuel >= 5 && lean == 1
        val complete = lean >= 2 && fuel >= 4
        val morning = date.plusDays(1).atStartOfDay().plusMinutes(plan.getLong("first")).atZone(zone).toInstant().toEpochMilli()
        val target = if (complete) morning else QuickTiming.next(now,local.minute,local.second,plan.optBoolean("exact"))
        val label = when { complete -> "meal"; optional -> "optional"; fuel >= 5 -> "Lean & Green"; lean > 0 -> "fueling"; else -> "meal" }
        alarm.put("target",target).put("kind",label).put("fallbackTarget",if (optional) morning else 0L)
            .put("checkin","").put("fallbackCheckin","")
        plan.put("fuel",fuel).put("lean",lean).put("day",day).put("last",now).put("local",date.toString())
            .put("carry",carry && !complete && !optional)
        val events = s.optJSONArray("events") ?: JSONArray()
        events.put(JSONObject().put("id",token).put("day",day).put("time",now)
            .put("zone",zone.id).put("localDate",date.toString()).put("type",kind))
        s.put("events",events).put("token",UUID.randomUUID().toString())
        if (!save(c,s)) return "Save failed. Check phone"
        FuelAlarms.sync(c,alarm)
        FuelForwardWidget.quickUpdate(c,date.toString(),fuel,lean,if(complete) 0L else target,optional,label)
        publish(c,s)
        wake?.invoke()
        return "Saved"
    }
}

class WatchRequests : WearableListenerService() {
    override fun onRequest(nodeId: String, path: String, request: ByteArray): Task<ByteArray> {
        val task = TaskCompletionSource<ByteArray>()
        Handler(Looper.getMainLooper()).post {
            val result = runCatching {
                require(path == "/ff/v1/log" && request.size in 1..256)
                val data = JSONObject(String(request,Charsets.UTF_8))
                val whenSent = data.getLong("time")
                require(whenSent in (System.currentTimeMillis()-60000L)..(System.currentTimeMillis()+60000L))
                QuickMeals.log(applicationContext,data.getString("kind"),data.getString("token"))
            }.getOrDefault("Check phone")
            task.setResult(result.toByteArray())
        }
        return task.task
    }
}
