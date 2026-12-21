package com.thrivestride.wear

import android.app.Activity
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.wear.tiles.TileService
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataItem
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import org.json.JSONObject
import java.util.Locale

internal object Timer {
    fun prefs(c: Context) = c.getSharedPreferences("ff-timer",Context.MODE_PRIVATE)
    fun receive(c: Context, item: DataItem) {
        if (item.uri.path != "/ff/v1/timer") return
        val data = DataMapItem.fromDataItem(item).dataMap
        val token = data.getString("token") ?: return
        val host = item.uri.host ?: return
        prefs(c).edit().putString("token",token).putString("host",host)
            .putLong("target",data.getLong("target")).putBoolean("optional",data.getBoolean("optional"))
            .putLong("fallback",data.getLong("fallback")).apply()
        TileService.getUpdater(c).requestUpdate(FuelTile::class.java)
    }
    fun refresh(c: Context) {
        Wearable.getDataClient(c).dataItems.addOnSuccessListener { items ->
            try { for (item in items) receive(c,item) } finally { items.release() }
        }
    }
    fun target(c: Context): Long {
        val p = prefs(c)
        val t = p.getLong("target",0)
        return if (p.getBoolean("optional",false) && System.currentTimeMillis() > t+2400000L)
            p.getLong("fallback",0) else t
    }
}

class TimerUpdates : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        for (e in events) if (e.type == DataEvent.TYPE_CHANGED) Timer.receive(this,e.dataItem)
    }
}

class WatchActivity : Activity() {
    private val handler = Handler(Looper.getMainLooper())
    private lateinit var label: TextView
    private lateinit var fuel: Button
    private lateinit var lean: Button
    private var busy = false
    private var resultUntil = 0L
    private fun dp(v: Int) = (v*resources.displayMetrics.density).toInt()
    private val tick = object : Runnable {
        override fun run() {
            val now = System.currentTimeMillis()
            val target = Timer.target(this@WatchActivity)
            val seconds = (target-now+999)/1000
            if (!busy && now >= resultUntil) {
                label.text = when {
                    target == 0L -> "Open app on phone"
                    seconds < -2400L -> "Check phone timer"
                    seconds <= 0 -> if (Timer.prefs(this@WatchActivity).getBoolean("optional",false)) "Optional" else "Due now"
                    else -> String.format(Locale.US,"Next  %d:%02d:%02d",seconds/3600,seconds/60%60,seconds%60)
                }
            }
            fuel.isEnabled = target != 0L && !busy
            lean.isEnabled = fuel.isEnabled
            handler.postDelayed(this,1000)
        }
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.BLACK)
        }
        label = TextView(this).apply { gravity=Gravity.CENTER; textSize=14f; setTextColor(Color.WHITE) }
        box.addView(label,dp(150),dp(40))
        fun action(name: String,kind: String,color: String): Button {
            val b = Button(this).apply {
                text=name
                isAllCaps=false
                textSize=15f
                setTextColor(Color.parseColor("#09201D"))
                background=GradientDrawable().apply { cornerRadius=dp(25).toFloat();setColor(Color.parseColor(color)) }
                setPadding(0,0,0,0)
                setOnClickListener { submit(kind,Timer.prefs(this@WatchActivity).getString("token","").orEmpty()) }
            }
            box.addView(b,LinearLayout.LayoutParams(dp(138),dp(48)).apply { topMargin=dp(4) })
            return b
        }
        fuel=action("Log Fueling","fuel","#89E5B5")
        lean=action("Lean & Green","lean","#A3D6FF")
        setContentView(box)
        Timer.refresh(applicationContext)
        val kind=intent.getStringExtra("kind")
        if (savedInstanceState==null && (kind=="fuel" || kind=="lean")) submit(kind,intent.getStringExtra("token").orEmpty())
    }
    private fun submit(kind: String,token: String) {
        if (busy) return
        val p=Timer.prefs(this)
        val host=p.getString("host",null) ?: return
        if (token.isBlank() || token!=p.getString("token",null)) {
            resultUntil=System.currentTimeMillis()+3500
            label.text="Timer changed. Retry"
            return
        }
        busy=true
        fuel.isEnabled=false
        lean.isEnabled=false
        label.text="Saving…"
        val bytes=JSONObject().put("kind",kind).put("time",System.currentTimeMillis()).put("token",token).toString().toByteArray()
        Wearable.getMessageClient(this).sendRequest(host,"/ff/v1/log",bytes).addOnCompleteListener { task ->
            if (isDestroyed || isFinishing) return@addOnCompleteListener
            val result=if (task.isSuccessful) task.result?.toString(Charsets.UTF_8) else null
            val saved=result=="Saved"
            label.text=if (saved) (if (kind=="fuel") "Fueling saved ✓" else "Lean & Green saved ✓")
                else result ?: "Unconfirmed. Check phone"
            resultUntil=System.currentTimeMillis()+4500
            Timer.refresh(applicationContext)
            if (saved) handler.postDelayed({ finish() },1400) else busy=false
        }
    }
    override fun onResume() { super.onResume(); tick.run() }
    override fun onPause() { handler.removeCallbacks(tick);super.onPause() }
}
