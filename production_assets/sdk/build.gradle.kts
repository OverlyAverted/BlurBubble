// build.gradle.kts — Android/Kotlin Library Module Scaffold for the BB-BLE-v1 Reference SDK.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "org.blurbubble.sdk"
    compileSdk = 35

    defaultConfig {
        minSdk = 26
        consumerProguardFiles("consumer-rules.pro")
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    sourceSets {
        getByName("main") {
            java.srcDirs(".")
            java.includes.addAll(
                listOf(
                    "BbBleV1Decoder.kt",
                    "BbBleV1Receiver.kt",
                    "BbBleV1Spatial.kt"
                )
            )
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
}
