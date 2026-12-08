plugins {
    id("com.android.application")
}

android {
    namespace = "th.checkb4send.watch"
    compileSdk = 35
    defaultConfig {
        applicationId = "th.checkb4send.watch"
        minSdk = 26 // notification channels
        targetSdk = 35
        versionCode = 1
        versionName = "0.1"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// Same link lists as the web app: regenerate assets/links.json from web/src/lib/links.js.
val syncLinks by tasks.registering(Exec::class) {
    workingDir = rootDir
    commandLine("node", "sync-links.mjs")
}
tasks.named("preBuild") { dependsOn(syncLinks) }
