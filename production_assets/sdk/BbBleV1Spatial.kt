// BbBleV1Spatial.kt — Kotlin Spatial Face-to-Beacon Matcher for BB-BLE-v1.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

package org.blurbubble.sdk

import kotlin.math.abs

data class BbFaceBox(
    val xCenterNorm: Float,
    val widthNorm: Float
)

data class BbSpatialBeacon(
    val privacyOpcode: Int,
    val childProtectionTag: Boolean = false,
    val bearingDeg: Float? = null,
    val distanceMeters: Float? = null,
    val rssiDbm: Int
)

data class BbSpatialConfig(
    val cameraHfovDeg: Float = 78.0f,
    val angleToleranceDeg: Float = 12.0f,
    val maxRangeMeters: Float = 8.0f,
    val minRssiDbm: Int = -70
)

enum class BbMatchReason {
    NONE,
    BEARING_DIRECT,
    BEARING_AMBIGUOUS,
    OMNI_FALLBACK
}

data class BbFaceDecision(
    var shouldRedact: Boolean = false,
    var privacyOpcode: Int = 0x00,
    var childProtectionTag: Boolean = false,
    var reason: BbMatchReason = BbMatchReason.NONE,
    var angularErrorDeg: Float? = null
)

object BbBleV1Spatial {
    private fun rank(opcode: Int, childTag: Boolean): Int {
        if (opcode == 0x00 && !childTag) return 0
        if (childTag && opcode == 0x00) return 2
        return opcode + 1 + if (childTag) 1 else 0
    }

    fun xToBearing(xNorm: Float, hfovDeg: Float): Float {
        val clamped = xNorm.coerceIn(0.0f, 1.0f)
        return (clamped - 0.5f) * hfovDeg
    }

    fun matchFaces(
        faces: List<BbFaceBox>,
        beacons: List<BbSpatialBeacon>,
        config: BbSpatialConfig = BbSpatialConfig()
    ): List<BbFaceDecision> {
        val decisions = faces.map { BbFaceDecision() }
        if (faces.isEmpty() || beacons.isEmpty()) return decisions

        val hfov = if (config.cameraHfovDeg > 1.0f) config.cameraHfovDeg else 78.0f
        val tolerance = config.angleToleranceDeg.coerceAtLeast(0.0f)
        val halfFov = hfov * 0.5f

        for (beacon in beacons) {
            val r = rank(beacon.privacyOpcode, beacon.childProtectionTag)
            if (r == 0 || beacon.rssiDbm < config.minRssiDbm) continue
            if (beacon.distanceMeters != null && beacon.distanceMeters > config.maxRangeMeters) continue

            val effectiveOp = if (beacon.privacyOpcode == 0x00) 0x01 else beacon.privacyOpcode

            if (beacon.bearingDeg == null) {
                for (i in faces.indices) {
                    val cur = rank(decisions[i].privacyOpcode, decisions[i].childProtectionTag)
                    if (!decisions[i].shouldRedact || r > cur) {
                        decisions[i].shouldRedact = true
                        decisions[i].privacyOpcode = effectiveOp
                        decisions[i].childProtectionTag = decisions[i].childProtectionTag || beacon.childProtectionTag
                        if (decisions[i].reason == BbMatchReason.NONE) {
                            decisions[i].reason = BbMatchReason.OMNI_FALLBACK
                        }
                    }
                }
                continue
            }

            if (abs(beacon.bearingDeg) > (halfFov + tolerance)) continue

            val matches = faces.indices.filter { i ->
                val faceBearing = xToBearing(faces[i].xCenterNorm, hfov)
                val faceHalfDeg = (faces[i].widthNorm * 0.5f) * hfov
                abs(faceBearing - beacon.bearingDeg) <= (tolerance + faceHalfDeg)
            }
            if (matches.isEmpty()) continue
            val reason = if (matches.size == 1) BbMatchReason.BEARING_DIRECT else BbMatchReason.BEARING_AMBIGUOUS

            for (i in matches) {
                val faceBearing = xToBearing(faces[i].xCenterNorm, hfov)
                val err = abs(faceBearing - beacon.bearingDeg)
                val cur = rank(decisions[i].privacyOpcode, decisions[i].childProtectionTag)
                if (!decisions[i].shouldRedact || r > cur) {
                    decisions[i].shouldRedact = true
                    decisions[i].privacyOpcode = effectiveOp
                    decisions[i].childProtectionTag = decisions[i].childProtectionTag || beacon.childProtectionTag
                    decisions[i].reason = reason
                    decisions[i].angularErrorDeg = err
                }
            }
        }
        return decisions
    }
}
