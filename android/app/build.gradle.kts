plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "io.github.jechavaria.motocall"
    compileSdk = 36
    defaultConfig {
        applicationId = "io.github.jechavaria.motocall"
        minSdk = 26
        targetSdk = 34
        versionCode = 11
        // La versión visible sale de web/package.json; aquí solo se sube versionCode.
        versionName = (groovy.json.JsonSlurper().parse(file("../../web/package.json")) as Map<*, *>)["version"] as String
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
