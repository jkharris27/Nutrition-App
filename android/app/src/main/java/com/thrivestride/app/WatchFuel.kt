package com.thrivestride.app

import android.content.Context
import android.net.Uri
import com.google.android.gms.wearable.DataItem
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import org.json.JSONArray
import org.json.JSONObject
import java.time.ZoneId
import java.util.UUID

internal data class FuelTap(val id: String, val time: Long, val zone: ZoneId, val partner: String = "")

// One persistent DataItem per watch. Read the whole queue so coalesced updates
// during a disconnection still deliver every tap. Only receipts clear the watch.
internal object WatchFuel {
    const val PATH = "/ff/v1/fuel"
    const val WEEK = 7L*24*60*60*1000

    fun validTime(at: Long, now: Long) = at in (now-WEEK)..(now+60000L)
    fun duplicate(at: Long, times: List<Long>) = times.any { it in (at-59999L)..(at+59999L) }

    fun restore(c: Context) {
        val uri = Uri.parse("wear://*$PATH")
        Wearable.getDataClient(c).getDataItems(uri).addOnSuccessListener { items ->
            try { for (item in items) receive(c,item)?.invoke() } finally { items.release() }
        }
    }

    // Copy values while the event buffer is valid, then serialize mutations
    // alongside alarm actions and WebView imports on the main looper.
    fun receive(c: Context, item: DataItem): (() -> Unit)? {
        if (item.uri.path != PATH) return null
        val data = DataMapItem.fromDataItem(item).dataMap
        val phone = data.getString("phone") ?: return null
        val watch = data.getString("watch") ?: return null
        val queue = data.getString("queue") ?: return null
        if (queue.length > 8192 || runCatching { UUID.fromString(watch).toString() }.getOrNull()!=watch) return null
        return {
            runCatching {
                if (phone != QuickMeals.phoneKey(c)) return@runCatching
                val batch = JSONArray(queue)
                if (batch.length() !in 1..40) return@runCatching
                val taps = (0 until batch.length()).map { i ->
                    val e = batch.getJSONObject(i)
                    val id = e.getString("id")
                    require(UUID.fromString(id).toString()==id)
                    val partner = e.optString("partner","")
                    require(partner.isEmpty() || Regex("[a-f0-9]{32}").matches(partner))
                    FuelTap(id,e.getLong("time"),ZoneId.of(e.getString("zone")),partner)
                }.sortedBy { it.time }
                val results = JSONObject()
                for (tap in taps) {
                    val result = QuickMeals.fueling(c,tap) ?: break
                    results.put(tap.id,result)
                }
                if (results.length()>0) {
                    val req = PutDataMapRequest.create("/ff/v1/fuel-result/$watch")
                    req.dataMap.putString("phone",phone)
                    req.dataMap.putString("results",results.toString())
                    Wearable.getDataClient(c).putDataItem(req.asPutDataRequest().setUrgent())
                }
            }
            Unit
        }
    }
}
