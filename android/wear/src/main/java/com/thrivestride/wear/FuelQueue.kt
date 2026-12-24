package com.thrivestride.wear

import android.content.Context
import android.text.format.DateFormat
import com.google.android.gms.wearable.DataMap
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import org.json.JSONArray
import org.json.JSONObject
import java.time.ZoneId
import java.util.Date
import java.util.UUID

// Called only on the main looper. The local queue also survives a failed
// Play services write. Reopening the app retries it with identical event IDs.
internal object FuelQueue {
    private fun pending(c: Context) = JSONArray(Timer.prefs(c).getString("pendingFuel",null) ?: "[]")
    private fun clock(c: Context, at: Long) = DateFormat.getTimeFormat(c).format(Date(at))

    fun partner(c: Context): String {
        val p=Timer.prefs(c)
        val phone=p.getString("phone",null) ?: return ""
        return if (phone==p.getString("partnerPhone",null)) p.getString("partner","").orEmpty() else ""
    }

    fun status(c: Context): String {
        val p = Timer.prefs(c)
        val count = pending(c).length()
        val error = p.getString("fuelError",null)
        if (error!=null) return error
        if (count>0) return "$count pending phone"
        val id=p.getString("lastShare",null)
        if (!id.isNullOrEmpty() && System.currentTimeMillis()-p.getLong("lastTap",0) in 0L..43200000L) {
            if (p.getString("lastPair",null)!=partner(c)) return "Check partner"
            if (p.getString("shareEvent",null)!=id) return "Partner queued"
            return when (p.getString("shareStage",null)) {
                "sent" -> "Sent to partner"
                "both" -> "Both synced ✓"
                "changed" -> "Check partner"
                else -> "Partner queued"
            }
        }
        val last = p.getLong("syncedFuel",0)
        return if (last>0 && System.currentTimeMillis()-last in 0L..43200000L)
            "Phone " + clock(c,last) else if (partner(c).isNotEmpty()) "Hold Fueling for both" else ""
    }

    fun add(c: Context,shareWith: String): String? {
        val p = Timer.prefs(c)
        val phone = p.getString("phone",null) ?: return "Open app on phone"
        val q = pending(c)
        val now = System.currentTimeMillis()
        if (q.length()>0 && phone!=p.getString("fuelPhone",null)) return "Check pairing on phone"
        if (now-p.getLong("lastTap",0) in 0L until 60000L) return status(c).ifEmpty { "Already logged" }
        if (q.length()>=40) return "Sync with phone first"
        val watch = p.getString("watch",null) ?: UUID.randomUUID().toString()
        val id=UUID.randomUUID().toString()
        val entry=JSONObject().put("id",id).put("time",now).put("zone",ZoneId.systemDefault().id)
        if (shareWith.isNotEmpty()) {
            if (shareWith!=partner(c)) return "Check partner"
            entry.put("partner",shareWith)
        }
        q.put(entry)
        if (!p.edit().putString("watch",watch).putString("fuelPhone",phone)
                .putString("pendingFuel",q.toString()).putLong("lastTap",now)
                .putString("lastShare",if (shareWith.isNotEmpty()) id else "")
                .putString("lastPair",shareWith)
                .remove("fuelError").commit()) return "Check watch storage"
        publish(c)
        return null
    }

    fun retry(c: Context) {
        if (pending(c).length()>0) publish(c)
    }

    private fun publish(c: Context) {
        val p = Timer.prefs(c)
        val q = pending(c)
        val phone = p.getString("fuelPhone",null) ?: return
        val watch = p.getString("watch",null) ?: return
        val payload = q.toString()
        fun failed() {
            if (payload==pending(c).toString() && q.length()>0)
                p.edit().putString("fuelError","Saved here. Reopen to sync.").apply()
        }
        runCatching {
            val req = PutDataMapRequest.create("/ff/v1/fuel")
            req.dataMap.putString("phone",phone)
            req.dataMap.putString("watch",watch)
            req.dataMap.putString("queue",payload)
            req.dataMap.putLong("retry",System.currentTimeMillis())
            Wearable.getDataClient(c).putDataItem(req.asPutDataRequest().setUrgent())
                .addOnFailureListener { failed() }
        }.onFailure { failed() }
    }

    fun receipt(c: Context, path: String, data: DataMap) {
        val p = Timer.prefs(c)
        val watch = p.getString("watch",null) ?: return
        if (path!="/ff/v1/fuel-result/$watch" || data.getString("phone")!=p.getString("fuelPhone",null)) return
        val results = JSONObject(data.getString("results") ?: return)
        val q = pending(c)
        val left = JSONArray()
        var latest = p.getLong("syncedFuel",0)
        var problem: String? = null
        for (i in 0 until q.length()) {
            val e = q.getJSONObject(i)
            val id = e.getString("id")
            val at = e.getLong("time")
            when {
                !results.has(id) -> left.put(e)
                results.getString(id)=="Saved" -> latest = maxOf(latest,at)
                else -> problem = clock(c,at)+" · "+results.getString(id)
            }
        }
        if (left.length()==q.length()) return
        if (p.edit().putString("pendingFuel",left.toString()).putLong("syncedFuel",latest)
                .putString("fuelError",problem).commit()) publish(c)
    }
}
