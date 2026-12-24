package com.thrivestride.app

import java.time.Instant
import java.time.ZoneId
import java.util.UUID
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

class WatchFuelTest {
    private val morning = Instant.parse("2026-12-23T12:00:00Z").toEpochMilli()
    private val zone = ZoneId.of("America/Chicago")
    private fun meal(at: Long) = FuelTap(UUID.randomUUID().toString(),at,zone)
    private val state = JSONObject("""{"plan":{"day":"2026-12-23","first":360,"exact":true},
        "alarm":{"target":1},"token":"initial"}""")
    private fun deliver(t: FuelTap, received: Long = morning+21600000L) =
        QuickMeals.prepare(state,"fuel",state.getString("token"),null,t.time,t,received)

    @Test fun offlineRetryAndMultipleMeals() {
        val first = meal(morning)
        assertEquals("New",deliver(first))
        assertEquals("Replay",deliver(first))
        assertEquals("Already logged. Check phone",deliver(meal(morning+59999)))
        assertEquals("New",deliver(meal(morning+9000000)))
        val events = state.getJSONArray("events")
        assertEquals(2,events.length())
        assertEquals(first.id,events.getJSONObject(0).getString("id"))
        assertEquals(morning,events.getJSONObject(0).getLong("time"))
        assertEquals(morning+18000000L,state.getJSONObject("alarm").getLong("target"))
        state.remove("events")
        assertEquals("Replay",deliver(first))
        assertFalse(state.has("events"))
    }
    @Test fun delayedEntryKeepsNewerClockAndWatchDate() {
        assertEquals("New",deliver(meal(morning+9000000)))
        val target = state.getJSONObject("alarm").getLong("target")
        assertEquals("History",deliver(meal(morning)))
        assertEquals("History",deliver(meal(morning-7*3600000L)))
        assertEquals("2026-12-22",state.getJSONArray("events").getJSONObject(2).getString("day"))
        assertEquals(2,state.getJSONObject("plan").getInt("fuel"))
        assertEquals(target,state.getJSONObject("alarm").getLong("target"))
        assertEquals("Already logged. Check phone",deliver(meal(morning+1000)))
    }
    @Test fun guardrails() {
        assertEquals("Check date on phone",deliver(meal(morning-WatchFuel.WEEK)))
        assertEquals("Check date on phone",deliver(meal(morning+61000),morning))
        state.getJSONObject("plan").put("fuel",5)
        assertEquals("Confirm extra meal on phone",deliver(meal(morning)))
        assertFalse(state.has("events"))
    }
}
