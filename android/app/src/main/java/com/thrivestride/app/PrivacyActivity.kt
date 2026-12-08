package com.thrivestride.app

import android.app.Activity
import android.os.Bundle
import android.widget.TextView

class PrivacyActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(TextView(this).apply {
            textSize = 18f
            setPadding(32, 48, 32, 32)
            text = "ThriveStride privacy\n\nThriveStride requests read-only access to steps, weight, body fat, height, lean mass, body water mass, bone mass and basal metabolic rate so you can see your daily totals and recent measurements. Imported records and your food, workout and water logs are stored on this device. The Android app does not send health information to a server. Export or restore backups only when you choose; backup files may contain private information. Revoke access at any time in Health Connect. Clear ThriveStride's app storage to remove its local records."
        })
    }
}
