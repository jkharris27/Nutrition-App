package com.thrivestride.wear

import android.content.ComponentName
import android.content.Context
import android.graphics.*
import android.graphics.drawable.Icon
import androidx.wear.watchface.complications.data.*
import androidx.wear.watchface.complications.datasource.*
import com.google.android.gms.wearable.DataMap
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/** The bottom gauge mirrors the phone's elapsed day and pace, without individual health records. */
class CoachService : ComplicationDataSourceService() {
    companion object {
        fun receive(c: Context, data: DataMap) {
            val t=data.getLong("time")
            val prefs=Timer.prefs(c)
            if (prefs.getLong("coachTime",0)==t) return
            prefs.edit().putLong("coachTime",t).putInt("progress",data.getInt("progress"))
                .putInt("severity",data.getInt("severity")).putString("status",data.getString("status")).apply()
            ComplicationDataSourceUpdateRequester.create(c,ComponentName(c,CoachService::class.java)).requestUpdateAll()
        }
    }
    override fun getPreviewData(type: ComplicationType): ComplicationData? =
        if (type==ComplicationType.SMALL_IMAGE) meter("green",42,0) else null

    override fun onComplicationRequest(request: ComplicationRequest, listener: ComplicationRequestListener) {
        val p=Timer.prefs(this)
        val t=p.getLong("coachTime",0)
        val fresh=System.currentTimeMillis()-t in 0L..3600000L &&
            Instant.ofEpochMilli(t).atZone(ZoneId.systemDefault()).toLocalDate()==LocalDate.now()
        listener.onComplicationData(meter(if (fresh) p.getString("status","") else "",
            p.getInt("progress",0),p.getInt("severity",0)))
        if (t==0L) Timer.refresh(applicationContext)
    }

    private fun meter(status: String?, progress: Int, severity: Int): ComplicationData {
        val known=status=="green" || status=="yellow" || status=="red"
        val bitmap=Bitmap.createBitmap(208,48,Bitmap.Config.ARGB_8888)
        val c=Canvas(bitmap)
        c.drawColor(Color.BLACK)
        val p=Paint(Paint.ANTI_ALIAS_FLAG)
        p.color=Color.rgb(52,68,77)
        c.drawRoundRect(3f,4f,205f,16f,6f,6f,p)
        if (known && progress>0) {
            val end=3f+maxOf(12f,progress.coerceIn(0,100)*2.02f)
            val mint=Color.rgb(65,240,169)
            val gold=Color.rgb(255,201,75)
            val red=Color.rgb(251,117,113)
            val colors=when(status) {
                "red" -> intArrayOf(mint,gold,red)
                "yellow" -> intArrayOf(mint,gold)
                else -> intArrayOf(mint,if (severity>0) Color.rgb(177,229,121) else mint)
            }
            p.shader=LinearGradient(3f,0f,end,0f,colors,null,Shader.TileMode.CLAMP)
            c.drawRoundRect(3f,4f,end,16f,6f,6f,p)
            p.shader=null
        }
        p.color=Color.rgb(194,211,224)
        p.textSize=21f
        p.textAlign=Paint.Align.CENTER
        p.typeface=Typeface.create("sans-serif-condensed",Typeface.BOLD_ITALIC)
        c.drawText(if (known) "COACHING" else "AWAITING SYNC",104f,40f,p)
        val image=SmallImage.Builder(Icon.createWithBitmap(bitmap),SmallImageType.PHOTO).build()
        val label=if (known) "Coaching $status, $progress percent of day elapsed" else "Coaching awaiting sync"
        return SmallImageComplicationData.Builder(image,PlainComplicationText.Builder(label).build()).build()
    }
}
