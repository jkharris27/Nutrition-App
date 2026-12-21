package com.thrivestride.wear

import android.text.format.DateFormat
import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.ColorBuilders.argb
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.sp
import androidx.wear.protolayout.LayoutElementBuilders as Layout
import androidx.wear.protolayout.ModifiersBuilders as Mod
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders as Timeline
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import java.util.Date

class FuelTile : TileService() {
    private fun text(value: String, color: Int, size: Float) = Layout.Text.Builder()
        .setText(value).setFontStyle(Layout.FontStyle.Builder().setColor(argb(color)).setSize(sp(size)).build()).build()

    private fun button(name: String,kind: String,token: String,color: Int): Layout.Box {
        fun extra(value: String) = ActionBuilders.AndroidStringExtra.Builder().setValue(value).build()
        val activity = ActionBuilders.AndroidActivity.Builder().setPackageName(packageName)
            .setClassName(WatchActivity::class.java.name).addKeyToExtraMapping("kind",extra(kind))
            .addKeyToExtraMapping("token",extra(token)).build()
        val click = Mod.Clickable.Builder().setId(kind)
            .setOnClick(ActionBuilders.LaunchAction.Builder().setAndroidActivity(activity).build()).build()
        val background = Mod.Background.Builder().setColor(argb(color))
            .setCorner(Mod.Corner.Builder().setRadius(dp(24f)).build()).build()
        return Layout.Box.Builder().setWidth(dp(136f)).setHeight(dp(48f))
            .setModifiers(Mod.Modifiers.Builder().setClickable(click).setBackground(background).build())
            .addContent(text(name,0xff09201d.toInt(),15f)).build()
    }
    override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> {
        val token=Timer.prefs(this).getString("token","").orEmpty()
        if (token.isEmpty()) Timer.refresh(applicationContext)
        val target=Timer.target(this)
        val now=System.currentTimeMillis()
        val timeline=Timeline.Timeline.Builder()
        val fuel=button("Log Fueling","fuel",token,0xff89e5b5.toInt())
        val lean=button("Lean & Green","lean",token,0xffa3d6ff.toInt())
        val spacer=Layout.Spacer.Builder().setHeight(dp(5f)).build()
        fun frame(label:String,from:Long=0,to:Long=0) {
            val col=Layout.Column.Builder().addContent(text(label,0xffffffff.toInt(),14f))
                .addContent(spacer).addContent(fuel).addContent(spacer).addContent(lean)
            val entry=Timeline.TimelineEntry.Builder().setLayout(Layout.Layout.Builder().setRoot(col.build()).build())
            if (to>from) entry.setValidity(Timeline.TimeInterval.Builder().setStartMillis(from).setEndMillis(to).build())
            timeline.addTimelineEntry(entry.build())
        }
        if (target==0L) frame("Open on phone") else {
            val at=DateFormat.getTimeFormat(this).format(Date(target))
            frame("Target  $at")
            // Let Wear OS advance the countdown without polling or waking the phone.
            for (n in 180 downTo 5 step 5) {
                val end=target-(n-5)*60000L
                if (end>now) frame("~$n min  ·  $at",end-300000L,end)
            }
            val optional=Timer.prefs(this).getBoolean("optional",false) && target==Timer.prefs(this).getLong("target",0)
            frame(if(optional) "Optional" else "Due now",target,target+2400000L)
        }
        return Futures.immediateFuture(TileBuilders.Tile.Builder().setResourcesVersion("1")
            .setFreshnessIntervalMillis(900000L).setTileTimeline(timeline.build()).build())
    }
    override fun onTileResourcesRequest(requestParams: RequestBuilders.ResourcesRequest):
        ListenableFuture<ResourceBuilders.Resources> = Futures.immediateFuture(ResourceBuilders.Resources.Builder().setVersion("1").build())
}
