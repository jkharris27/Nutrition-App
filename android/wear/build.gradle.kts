plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "com.thrivestride.wear"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.thrivestride.app"
        minSdk = 30
        targetSdk = 35
        versionCode = 1014003
        versionName = "1.14.3"
    }
    buildTypes { getByName("debug") { applicationIdSuffix = ".test" } }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    sourceSets.getByName("main").res.srcDir(layout.buildDirectory.dir("generated/watchIcons"))
}
val copyIcon by tasks.registering(Sync::class) {
    from(rootProject.file("app/src/main/res")) { include("drawable-nodpi/fuel_forward_icon.png") }
    into(layout.buildDirectory.dir("generated/watchIcons"))
}
tasks.named("preBuild").configure { dependsOn(copyIcon) }
dependencies {
    implementation("androidx.wear.watchface:watchface-complications-data-source:1.2.1")
    implementation("com.google.android.gms:play-services-wearable:19.0.0")
    implementation("androidx.wear.tiles:tiles:1.4.1")
    implementation("androidx.wear.protolayout:protolayout:1.2.1")
    implementation("com.google.guava:guava:33.3.1-android")
}
