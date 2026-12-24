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
import android.widget.ScrollView
import java.util.UUID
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
        val path = item.uri.path ?: return
        if (path=="/ff/v1/partner") {
            val data=DataMapItem.fromDataItem(item).dataMap
            prefs(c).edit().putString("partnerPhone",data.getString("phone"))
                .putString("partner",data.getString("partner"))
                .putString("shareEvent",data.getString("event"))
                .putString("shareStage",data.getString("stage")).apply()
            return
        }
        if (path.startsWith("/ff/v1/fuel-result/")) {
            val data = DataMapItem.fromDataItem(item).dataMap
            Handler(Looper.getMainLooper()).post { FuelQueue.receipt(c.applicationContext,path,data) }
            return
        }
        if (item.uri.path == "/ff/v1/coach") {
            CoachService.receive(c,DataMapItem.fromDataItem(item).dataMap)
            return
        }
        if (item.uri.path != "/ff/v1/timer") return
        val data = DataMapItem.fromDataItem(item).dataMap
        val token = data.getString("token") ?: return
        val host = item.uri.host ?: return
        prefs(c).edit().putString("token",token).putString("host",host)
            .putString("phone",data.getString("phone"))
            .putLong("target",data.getLong("target")).putBoolean("optional",data.getBoolean("optional"))
            .putInt("actionsVersion",data.getInt("actionsVersion"))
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
    private val diameter get() = minOf(resources.configuration.screenWidthDp,resources.configuration.screenHeightDp)
    private val width get() = (diameter*.37f).toInt()
    private val height get() = (diameter*.215f).toInt().coerceIn(40,52)
    private var countdown: TextView? = null
    private var syncLabel: TextView? = null
    private var busy = false
    private fun dp(v: Int) = (v*resources.displayMetrics.density).toInt()
    private fun token() = Timer.prefs(this).getString("token","").orEmpty()
    private val tick = object : Runnable {
        override fun run() {
            val target = Timer.target(this@WatchActivity)
            val seconds = (target-System.currentTimeMillis()+999)/1000
            countdown?.text = when {
                target == 0L -> "Open app on phone"
                seconds <= 0 -> if (Timer.prefs(this@WatchActivity).getBoolean("optional",false)) "Optional" else "Due now"
                else -> String.format(Locale.US,"Next  %d:%02d:%02d",seconds/3600,seconds/60%60,seconds%60)
            }
            syncLabel?.let {
                val status = FuelQueue.status(this@WatchActivity)
                it.text = status
                it.visibility = if (status.isEmpty()) android.view.View.GONE else android.view.View.VISIBLE
            }
            handler.postDelayed(this,1000)
        }
    }
    private fun panel(scroll: Boolean=false): LinearLayout {
        countdown=null
        syncLabel=null
        val box=LinearLayout(this).apply {
            orientation=LinearLayout.VERTICAL
            gravity=Gravity.CENTER
            setBackgroundColor(Color.BLACK)
        }
        if (scroll) {
            val pad=dp(diameter/6)
            box.setPadding(0,pad,0,pad)
            setContentView(ScrollView(this).apply { isFillViewport=true;addView(box) })
        } else setContentView(box)
        return box
    }
    private fun line(box: LinearLayout,name: String,size: Float=14f): TextView {
        val label=TextView(this).apply {
            gravity=Gravity.CENTER;textSize=size;setTextColor(Color.WHITE);text=name
            setPadding(0,dp(3),0,dp(3))
        }
        box.addView(label,dp(width*2),-2)
        return label
    }
    private fun row(box: LinearLayout): LinearLayout {
        val r=LinearLayout(this).apply { gravity=Gravity.CENTER }
        box.addView(r,-2,-2)
        return r
    }
    private fun button(box: LinearLayout,name: String,color: String,w: Int=width,hold: (() -> Unit)?=null,action: ()->Unit) {
        val b=Button(this).apply {
            isAllCaps=false;text=name;textSize=13f;minHeight=dp(this@WatchActivity.height);minWidth=0
            minimumWidth=0;minimumHeight=dp(this@WatchActivity.height)
            setTextColor(Color.parseColor("#09201D"))
            background=GradientDrawable().apply { cornerRadius=dp(23).toFloat();setColor(Color.parseColor(color)) }
            setPadding(dp(3),dp(4),dp(3),dp(4))
            setOnClickListener { if (!busy) action() }
            if (hold!=null) setOnLongClickListener {
                if (!busy) hold()
                true
            }
        }
        box.addView(b,LinearLayout.LayoutParams(dp(w),-2).apply { setMargins(dp(2),dp(2),dp(2),dp(2)) })
    }
    private fun home() {
        val box=panel()
        countdown=line(box,"Next",13f)
        val top=row(box)
        button(top,"Fueling","#89E5B5",hold={ shareFuel() }) { send("fuel") }
        button(top,"Lean &\nGreen","#A3D6FF") { send("lean") }
        val bottom=row(box)
        button(bottom,"Water","#65DCF4") { water() }
        button(bottom,"Snack","#FFCC74") { snacks() }
        syncLabel=line(box,FuelQueue.status(this),11f)
    }
    private fun shareFuel(expected: String=FuelQueue.partner(this)) {
        if (expected.isEmpty() || expected!=FuelQueue.partner(this)) {
            message("Check Partner Sync on your phone.")
            handler.postDelayed({ home() },2400)
            return
        }
        send("fuel",partner=expected)
    }
    private fun fuelOptions() {
        val box=panel()
        val pair=FuelQueue.partner(this)
        line(box,"Fueling",14f)
        button(box,"Just me","#89E5B5",width*2-15) { send("fuel") }
        if (pair.isNotEmpty()) button(box,"Log for both","#A3D6FF",width*2-15) { shareFuel(pair) }
        else button(box,"Cancel","#CDDAE0",width*2-25) { finish() }
    }
    private fun water() {
        val box=panel()
        line(box,"Water",14f)
        for (pair in listOf(8,12,20,40).chunked(2)) {
            val r=row(box)
            for (oz in pair) button(r,"+ $oz oz","#65DCF4") { send("water",JSONObject().put("oz",oz)) }
        }
    }
    private fun snacks(start: Int=0) = send("favorites",JSONObject().put("start",start))
    private fun favorites(page: JSONObject,start: Int) {
        val foods=page.getJSONArray("items")
        val rev=page.getString("revision")
        val box=panel(true)
        line(box,"Snack favorites")
        if (foods.length()==0) line(box,"Favorite a snack in Fuel Forward first.")
        for (i in 0 until foods.length()) {
            val food=foods.getJSONObject(i)
            button(box,food.getString("name")+"\n"+food.optString("serving"),"#FFDA98",width*2) {
                portion(food,rev,start)
            }
        }
        if (start>0) button(box,"Previous","#CDDAE0",width*2) { snacks(start-16) }
        if (page.getInt("total")>start+foods.length()) button(box,"More","#CDDAE0",width*2) { snacks(start+16) }
    }
    private fun portion(food: JSONObject,rev: String,start: Int) {
        val box=panel(true)
        line(box,food.getString("name"))
        line(box,"1 serving · "+food.optString("serving"),12f)
        var quarters=4
        val controls=row(box)
        val value=TextView(this).apply { text="1";gravity=Gravity.CENTER;textSize=15f;setTextColor(Color.WHITE) }
        fun adjust(by: Int) {
            quarters=(quarters+by).coerceIn(1,400)
            value.text=(quarters/4.0).toString().removeSuffix(".0")
        }
        button(controls,"−","#D5DFE3",40) { adjust(-1) }
        controls.addView(value,dp(54),dp(40))
        button(controls,"+","#D5DFE3",40) { adjust(1) }
        button(box,"Save snack","#FFCC74",width*2-10) {
            send("snack",JSONObject().put("index",food.getInt("index")).put("revision",rev).put("quarters",quarters))
        }
        button(box,"Change snack","#D5DFE3",width*2-16) { snacks(start) }
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Timer.refresh(applicationContext)
        val face=intent.component?.className?.substringAfterLast('.')
        val kind=intent.getStringExtra("kind")
        when {
            savedInstanceState!=null -> home()
            face=="FaceWater" || kind=="water" -> water()
            face=="FaceSnack" || kind=="snack" -> snacks()
            face=="FaceFuel" || (kind=="fuel" && FuelQueue.partner(this).isNotEmpty()) -> fuelOptions()
            face=="FaceLean" -> {
                val box=panel()
                line(box,"Log Lean & Green?")
                button(box,"Log now","#89E5B5",width*2-15) { send("lean") }
                button(box,"Cancel","#CDDAE0",width*2-25) { finish() }
            }
            kind=="fuel" || kind=="lean" -> send(kind,auth=intent.getStringExtra("token").orEmpty())
            else -> home()
        }
    }
    private fun message(msg: String) { line(panel(),msg) }
    private fun send(kind: String,body: JSONObject=JSONObject(),auth: String=token(),partner: String="") {
        if (busy) return
        val p=Timer.prefs(this)
        val host=p.getString("host","").orEmpty()
        if (kind=="fuel" && !p.getString("phone",null).isNullOrBlank()) {
            // An exported activity must never log an arbitrary launch intent.
            // The tile supplies the current token. A stale tile opens the app.
            if (auth.isBlank() || auth!=token()) return home()
            busy=true
            val error=FuelQueue.add(applicationContext,partner)
            if (error!=null) {
                message(error)
                handler.postDelayed({ busy=false;home() },2200)
                return
            }
            val box=panel()
            line(box,if(partner.isEmpty()) "Fueling" else "For both",17f)
            syncLabel=line(box,FuelQueue.status(this),14f)
            handler.postDelayed({ finish() },3000)
            return
        }
        if (partner.isNotEmpty()) return message("Open Fuel Forward on phone.")
        if (host.isBlank() || auth.isBlank()) return message("Open Fuel Forward on your phone once.")
        if (auth!=token()) return message("Timer changed. Try again.")
        if (kind!="fuel" && kind!="lean" && p.getInt("actionsVersion",0)<2)
            return message("Update and open Fuel Forward on your phone.")
        busy=true
        val read=kind=="favorites"
        message(if (read) "Loading favorites…" else "Saving…")
        if (kind=="water" || kind=="snack") body.put("id",UUID.randomUUID().toString())
        body.put("kind",kind).put("time",System.currentTimeMillis()).put("token",auth)
        Wearable.getMessageClient(this).sendRequest(host,"/ff/v1/log",body.toString().toByteArray()).addOnCompleteListener { task ->
            if (isDestroyed || isFinishing) return@addOnCompleteListener
            val result=if (task.isSuccessful) task.result?.toString(Charsets.UTF_8) else null
            when {
                read && result!=null && result.startsWith("{") -> {
                    busy=false
                    runCatching { favorites(JSONObject(result),body.getInt("start")) }.onFailure { message("Favorites unavailable") }
                }
                result=="Saved" -> {
                    val what=when(kind) {
                        "water" -> body.getInt("oz").toString()+" oz"
                        "snack" -> "Snack"
                        "lean" -> "Lean & Green"
                        else -> "Fueling"
                    }
                    message("$what saved ✓")
                    handler.postDelayed({ finish() },1400)
                }
                else -> message(result ?: if (read) "Connect your phone and try again." else "Save unconfirmed. Check your log.")
            }
            Timer.refresh(applicationContext)
        }
    }
    override fun onResume() {
        super.onResume()
        if (!busy) FuelQueue.retry(applicationContext)
        tick.run()
    }
    override fun onPause() { handler.removeCallbacks(tick);super.onPause() }
    override fun onDestroy() { handler.removeCallbacksAndMessages(null);super.onDestroy() }
}
