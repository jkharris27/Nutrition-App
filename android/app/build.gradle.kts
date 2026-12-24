plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "com.thrivestride.app"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.thrivestride.app"
        minSdk = 28
        targetSdk = 35
        versionCode = 1014005
        versionName = "1.14.5"
    }
    buildTypes {
        getByName("debug") {
            applicationIdSuffix = ".test"
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/webAssets"))
}
val copyWebAssets by tasks.registering(Sync::class) {
    from(rootProject.projectDir.parentFile) {
        include("index.html", "app.js", "styles.css", "manifest.webmanifest", "icon-192.png", "icon-512.png", "share-qr.svg", "sw.js")
    }
    into(layout.buildDirectory.dir("generated/webAssets"))
}
tasks.named("preBuild").configure { dependsOn(copyWebAssets) }
dependencies {
    implementation("com.google.android.gms:play-services-wearable:19.0.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.work:work-runtime:2.10.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.9.1")
    implementation("androidx.webkit:webkit:1.13.0")
    implementation("androidx.health.connect:connect-client:1.1.0")
    implementation("com.google.mlkit:text-recognition:16.0.1")
    implementation("com.google.mlkit:barcode-scanning:17.3.0")
}
