package com.thrivestride.app

import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.time.ZoneId
import java.util.UUID

class PartnerVaultTest {
    private val id="65432100-6543-4543-8543-654321000000"
    private val vault=PartnerVault("ab".repeat(16))
    // Non-production fixture made with the app.js WebCrypto implementation.
    private val payload="QAQiXIFm7nK1iCN5.lUPuXeFADtN_djttLerErXg2W92S-b0SXYI4o1pgjXx4rdlrIuNKgpj3OSzD93iVNmLFZHAON6TKc9kzmdwX"
    private val time=1800000000000L

    @Test fun compatibleWithWebViewAndIdempotent() {
        val room=vault.open(payload,8)
        assertEquals("write",vault.append(room,"sender",id,time))
        val copy=vault.open(vault.seal(room,9),9)
        val meal=copy.getJSONArray("meals").getJSONObject(0)
        assertEquals(4,meal.length())
        assertEquals("fuel",meal.getString("type"))
        assertEquals("sender",meal.getString("by"))
        assertEquals(time,meal.getLong("time"))
        assertEquals(id.replace("-",""),meal.getString("id"))
        assertEquals("sent",vault.append(copy,"sender",id,time))
        assertEquals("sent",vault.append(copy,"sender",UUID.randomUUID().toString(),time+590000))
        meal.put("received",true)
        assertEquals("both",vault.append(copy,"sender",id,time))
        assertEquals(1,copy.getJSONArray("meals").length())
    }

    @Test fun changedOrClosedPairDoesNotReceive() {
        val room=vault.open(payload,8)
        assertEquals("changed",vault.append(room,"another",id,time))
        room.put("closed",true)
        assertEquals("changed",vault.append(room,"sender",id,time))
        assertEquals(0,room.getJSONArray("meals").length())
    }

    @Test fun onlyExplicitSharesCarryPairing() {
        val state=JSONObject("""{"plan":{"day":"2027-01-15","first":360},"alarm":{},"token":"test"}""")
        fun add(at: Long,pair: String): String {
            val tap=FuelTap(UUID.randomUUID().toString(),at,ZoneId.of("UTC"),pair)
            return QuickMeals.prepare(state,"fuel",state.getString("token"),null,at,tap,at)
        }
        assertEquals("New",add(time,""))
        assertEquals("Fueling within 10 min",add(time+300000,"sender"))
        assertEquals("New",add(time+9000000,"sender"))
        val events=state.getJSONArray("events")
        assertFalse(events.getJSONObject(0).has("partner"))
        assertEquals("sender",events.getJSONObject(1).getString("partner"))
    }
}
