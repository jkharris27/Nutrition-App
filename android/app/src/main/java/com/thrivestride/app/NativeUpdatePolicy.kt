package com.thrivestride.app

/** A newer downloadable APK is not itself a reason to interrupt a compatible interface. */
internal fun shouldOfferNativeUpdate(installed: Long, minimum: Long, released: Long): Boolean =
    installed > 0L && minimum > installed && minimum <= 2100000000L &&
        released >= minimum && released <= 2100000000L
