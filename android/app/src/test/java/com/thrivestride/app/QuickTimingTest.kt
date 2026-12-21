package com.thrivestride.app

import org.junit.Assert.*
import org.junit.Test

class QuickTimingTest {
    @Test fun clock() {
        for (m in 0..59) {
            val time = (600 + m) * 60000L
            assertEquals(time + 9000000L, QuickTiming.next(time, m, 0, true))
            val rounded = (750 + (m + 14) / 30 * 30) * 60000L
            assertEquals(rounded, QuickTiming.next(time, m, 0, false))
        }
        assertEquals(780*60000L,QuickTiming.next(615*60000L+1000L,15,1,false))
    }
    @Test fun mealRules() {
        assertFalse(QuickTiming.allowed("water",0,0))
        assertTrue(QuickTiming.allowed("fuel",4,1))
        assertTrue(QuickTiming.allowed("lean",5,0))
        assertFalse(QuickTiming.allowed("lean",5,1))
        assertTrue(QuickTiming.allowed("fuel",5,1))
        assertFalse(QuickTiming.allowed("fuel",4,2))
        assertFalse(QuickTiming.allowed("lean",4,2))
    }
}
