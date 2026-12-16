package com.thrivestride.app

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeUpdatePolicyTest {
    @Test fun matchingWebReleaseDoesNotPromptWhenNativeIsCompatible() {
        assertFalse(shouldOfferNativeUpdate(1009005, 1008025, 1009008))
        assertFalse(shouldOfferNativeUpdate(1009009, 1009009, 1009010))
    }

    @Test fun sameOrOlderNativeReleaseDoesNotPrompt() {
        assertFalse(shouldOfferNativeUpdate(1009008, 1008025, 1009008))
        assertFalse(shouldOfferNativeUpdate(1009009, 1009009, 1009008))
    }

    @Test fun actualNativeRequirementPromptsOnlyForCompatiblePublishedApk() {
        assertTrue(shouldOfferNativeUpdate(1009008, 1009009, 1009009))
        assertTrue(shouldOfferNativeUpdate(1009008, 1009009, 1009010))
        assertFalse(shouldOfferNativeUpdate(1009008, 1009010, 1009009))
        assertFalse(shouldOfferNativeUpdate(1009008, 1009009, 2100000001))
    }
}
