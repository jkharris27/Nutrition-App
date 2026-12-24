package com.thrivestride.app

import android.content.Context
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import androidx.work.*
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import org.json.JSONObject
import java.security.KeyStore
import java.util.Base64
import java.util.concurrent.Executors
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

internal object PartnerLink {
    private const val ALIAS="watch-partner-v1"
    private val io = Executors.newSingleThreadExecutor()
    private fun prefs(c: Context) = c.getSharedPreferences(ALIAS,Context.MODE_PRIVATE)
    fun current(c: Context) = prefs(c).getString("partner","").orEmpty()

    private fun wrappingKey(): SecretKey {
        val store=KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(ALIAS,null) as? SecretKey)?.let { return it }
        val generator=KeyGenerator.getInstance("AES","AndroidKeyStore")
        generator.init(KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
        return generator.generateKey()
    }

    @Synchronized fun configure(context: Context, data: JSONObject) {
        val c=context.applicationContext
        val id=data.optString("partner","")
        val secret=data.optString("secret","")
        val format=Regex("[a-f0-9]{32}")
        if (id.isNotEmpty() && (!format.matches(id) || !format.matches(secret))) return
        if (current(c)!=id || id.isEmpty()) {
            prefs(c).edit().clear().putString("partner",id).commit()
        }
        publish(c)
        if (id.isEmpty()) return
        // Only the phone can open this copy for background delivery. If the
        // keystore is unavailable the regular in-app partner queue still works.
        io.execute {
            runCatching {
                val box=Cipher.getInstance("AES/GCM/NoPadding")
                box.init(Cipher.ENCRYPT_MODE,wrappingKey())
                box.updateAAD(id.toByteArray())
                val wrapped=Base64.getEncoder().encodeToString(box.iv+box.doFinal(secret.toByteArray()))
                synchronized(this) {
                    if (current(c)==id) prefs(c).edit().putString("wrapped",wrapped).commit()
                }
            }
        }
    }

    fun secret(c: Context,id: String): String? {
        if (id.isEmpty() || current(c)!=id) return null
        val data=Base64.getDecoder().decode(prefs(c).getString("wrapped",null) ?: return null)
        val box=Cipher.getInstance("AES/GCM/NoPadding")
        box.init(Cipher.DECRYPT_MODE,wrappingKey(),GCMParameterSpec(128,data,0,12))
        box.updateAAD(id.toByteArray())
        return String(box.doFinal(data.copyOfRange(12,data.size)),Charsets.UTF_8)
    }

    private fun publish(c: Context) {
        val p=prefs(c)
        runCatching {
            val req=PutDataMapRequest.create("/ff/v1/partner")
            req.dataMap.putString("phone",QuickMeals.phoneKey(c))
            req.dataMap.putString("partner",current(c))
            req.dataMap.putString("event",p.getString("event","").orEmpty())
            req.dataMap.putString("stage",p.getString("stage","").orEmpty())
            Wearable.getDataClient(c).putDataItem(req.asPutDataRequest().setUrgent())
        }
    }

    @Synchronized fun progress(c: Context,event: String,stage: String) {
        val p=prefs(c)
        if (event.isEmpty() || p.getString("event",null)!=event) return
        val stages=listOf("queued","sent","both","changed")
        if (stages.indexOf(stage)<=stages.indexOf(p.getString("stage","").orEmpty())) return
        p.edit().putString("stage",stage).apply()
        publish(c)
    }

    @Synchronized fun schedule(c: Context,tap: FuelTap) {
        if (tap.partner.isEmpty() || current(c)!=tap.partner) return
        val p=prefs(c)
        if (tap.time>p.getLong("time",0)) {
            p.edit().putString("event",tap.id).putLong("time",tap.time).putString("stage","queued").commit()
            publish(c)
        }
        // Only the event ID goes to WorkManager. Recover the original tap from
        // the phone's committed journal until the foreground queue takes over.
        runCatching {
            val task=OneTimeWorkRequest.Builder(WatchPartnerWorker::class.java)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .setInputData(Data.Builder().putString("event",tap.id).build())
            if (Build.VERSION.SDK_INT>=31) task.setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
            WorkManager.getInstance(c).enqueueUniqueWork("watch-share-"+tap.id,ExistingWorkPolicy.KEEP,task.build())
        }
    }
}

class WatchPartnerWorker(context: Context,params: WorkerParameters): Worker(context,params) {
    override fun doWork(): Result {
        val c=applicationContext
        val id=inputData.getString("event") ?: return Result.failure()
        val events=QuickMeals.pending(c)
        val event=(0 until events.length()).map { events.getJSONObject(it) }.find { it.optString("id")==id }
            ?: return Result.success() // Already handed to the app's persistent partner queue.
        val partner=event.optString("partner","")
        if (event.optString("type")!="fuel" || partner.isEmpty() || partner!=PartnerLink.current(c)) return Result.success()
        val at=event.getLong("time")
        if (System.currentTimeMillis()-at>30L*86400000L) return Result.success()
        return try {
            val secret=PartnerLink.secret(c,partner) ?: return if (runAttemptCount<5) Result.retry() else Result.failure()
            val stage=PartnerVault(secret).send(partner,id,at) { !isStopped && partner==PartnerLink.current(c) }
            PartnerLink.progress(c,id,stage)
            // Look for an acknowledgement briefly, then let normal phone
            // sync pick it up next time. The existing event is never re-added.
            if (stage=="sent" && runAttemptCount<4) Result.retry() else Result.success()
        } catch (_: Exception) { if (runAttemptCount<12) Result.retry() else Result.failure() }
    }
}
