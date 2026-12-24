package com.thrivestride.app

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

// Wire-compatible with the app's existing partner room. Never create or join
// a room from a watch action. A revision conflict retries from a fresh GET.
internal class PartnerVault(secret: String) {
    private fun digest(value: String)=MessageDigest.getInstance("SHA-256").digest(value.toByteArray())
    private val auth=digest("fuel-forward-auth-v1:meal-pair-v1:"+secret).joinToString("") { "%02x".format(it) }
    private val key=SecretKeySpec(digest("fuel-forward-encrypt-v1:meal-pair-v1:"+secret),"AES")
    private fun aad(revision: Long)="fuel-forward-records-v1:$revision".toByteArray()

    fun open(payload: String,revision: Long): JSONObject {
        val parts=payload.split('.')
        require(parts.size==2)
        val decode=Base64.getUrlDecoder()
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE,key,GCMParameterSpec(128,decode.decode(parts[0])))
        cipher.updateAAD(aad(revision))
        return JSONObject(String(cipher.doFinal(decode.decode(parts[1])),Charsets.UTF_8))
    }
    fun seal(room: JSONObject,revision: Long): String {
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE,key)
        cipher.updateAAD(aad(revision))
        val encode=Base64.getUrlEncoder().withoutPadding()
        return encode.encodeToString(cipher.iv)+"."+encode.encodeToString(cipher.doFinal(room.toString().toByteArray()))
    }

    private fun request(body: JSONObject?=null): JSONObject {
        val c=URL("https://fuel-forward-record-sync.harrisj1122.workers.dev/v1/vault").openConnection() as HttpURLConnection
        try {
            c.instanceFollowRedirects=false
            c.connectTimeout=15000
            c.readTimeout=15000
            c.setRequestProperty("Origin","https://appassets.androidplatform.net")
            c.setRequestProperty("Authorization","Bearer "+auth)
            c.setRequestProperty("Cache-Control","no-store")
            if (body!=null) {
                c.requestMethod="PUT"
                c.doOutput=true
                c.setRequestProperty("Content-Type","application/json")
                c.outputStream.use { it.write(body.toString().toByteArray()) }
            }
            check(c.responseCode in 200..299)
            val bytes=c.inputStream.use { input ->
                val output=java.io.ByteArrayOutputStream()
                val buffer=ByteArray(8192)
                while (true) {
                    val count=input.read(buffer)
                    if (count<0) break
                    check(output.size()+count<=2100000)
                    output.write(buffer,0,count)
                }
                output.toByteArray()
            }
            return JSONObject(String(bytes,Charsets.UTF_8))
        } finally { c.disconnect() }
    }

    fun append(room: JSONObject,partner: String,event: String,time: Long): String {
        val guest=room.optString("guest","")
        val host=room.optString("host","")
        if (room.optBoolean("closed") || guest.isBlank() || host.isBlank() || partner !in listOf(guest,host)) return "changed"
        val id=event.replace("-","")
        val removed=room.optJSONArray("removed") ?: JSONArray()
        if ((0 until removed.length()).any { removed.getJSONObject(it).optString("target")==id }) return "changed"
        val meals=room.getJSONArray("meals")
        for (i in 0 until meals.length()) {
            val meal=meals.getJSONObject(i)
            if (meal.optString("id")==id || (meal.optString("type")=="fuel" && kotlin.math.abs(meal.optLong("time")-time)<600000L)) {
                return if (meal.optBoolean("received") || meal.optString("by")!=partner) "both" else "sent"
            }
        }
        meals.put(JSONObject().put("id",id).put("by",partner).put("type","fuel").put("time",time))
        while (meals.length()>300) meals.remove(0)
        return "write"
    }

    fun send(partner: String,event: String,time: Long,active: ()->Boolean): String {
        val response=request()
        if (response.isNull("payload")) return "changed"
        val revision=response.getLong("revision")
        val room=open(response.getString("payload"),revision)
        val status=append(room,partner,event,time)
        if (status!="write") return status
        val body=JSONObject().put("expected",revision).put("payload",seal(room,revision+1))
        if (!active()) return "changed"
        request(body)
        return "sent"
    }
}
