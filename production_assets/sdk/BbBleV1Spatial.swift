// BbBleV1Spatial.swift — Swift Spatial Face-to-Beacon Matcher for BB-BLE-v1.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

import Foundation

public struct BbFaceBox: Equatable, Sendable {
    public let xCenterNorm: Float   // 0.0 (left) .. 1.0 (right)
    public let widthNorm: Float     // normalized width 0.0 .. 1.0

    public init(xCenterNorm: Float, widthNorm: Float) {
        self.xCenterNorm = xCenterNorm
        self.widthNorm = widthNorm
    }
}

public struct BbSpatialBeacon: Equatable, Sendable {
    public let privacyOpcode: UInt8
    public let childProtectionTag: Bool
    public let bearingDeg: Float?   // nil = omnidirectional BLE RSSI only
    public let distanceMeters: Float?
    public let rssiDbm: Int

    public init(
        privacyOpcode: UInt8,
        childProtectionTag: Bool = false,
        bearingDeg: Float? = nil,
        distanceMeters: Float? = nil,
        rssiDbm: Int
    ) {
        self.privacyOpcode = privacyOpcode
        self.childProtectionTag = childProtectionTag
        self.bearingDeg = bearingDeg
        self.distanceMeters = distanceMeters
        self.rssiDbm = rssiDbm
    }
}

public struct BbSpatialConfig: Equatable, Sendable {
    public let cameraHfovDeg: Float
    public let angleToleranceDeg: Float
    public let maxRangeMeters: Float
    public let minRssiDbm: Int

    public init(
        cameraHfovDeg: Float = 78.0,
        angleToleranceDeg: Float = 12.0,
        maxRangeMeters: Float = 8.0,
        minRssiDbm: Int = -70
    ) {
        self.cameraHfovDeg = cameraHfovDeg
        self.angleToleranceDeg = angleToleranceDeg
        self.maxRangeMeters = maxRangeMeters
        self.minRssiDbm = minRssiDbm
    }
}

public enum BbMatchReason: String, Sendable {
    case none
    case bearingDirect = "bearing_direct"
    case bearingAmbiguous = "bearing_ambiguous"
    case omniFallback = "omni_fallback"
}

public struct BbFaceDecision: Equatable, Sendable {
    public var shouldRedact: Bool
    public var privacyOpcode: UInt8
    public var childProtectionTag: Bool
    public var reason: BbMatchReason
    public var angularErrorDeg: Float?
}

public enum BbBleV1Spatial {
    private static func rank(opcode: UInt8, childTag: Bool) -> UInt8 {
        if opcode == 0x00 && !childTag { return 0 }
        if childTag && opcode == 0x00 { return 2 }
        return opcode &+ 1 &+ (childTag ? 1 : 0)
    }

    public static func xToBearing(xNorm: Float, hfovDeg: Float) -> Float {
        let clamped = max(0.0, min(1.0, xNorm))
        return (clamped - 0.5) * hfovDeg
    }

    public static func matchFaces(
        faces: [BbFaceBox],
        beacons: [BbSpatialBeacon],
        config: BbSpatialConfig = BbSpatialConfig()
    ) -> [BbFaceDecision] {
        var decisions = faces.map { _ in
            BbFaceDecision(
                shouldRedact: false,
                privacyOpcode: 0x00,
                childProtectionTag: false,
                reason: .none,
                angularErrorDeg: nil
            )
        }
        guard !faces.isEmpty, !beacons.isEmpty else { return decisions }

        let hfov = config.cameraHfovDeg > 1.0 ? config.cameraHfovDeg : 78.0
        let tolerance = max(0.0, config.angleToleranceDeg)
        let halfFov = hfov * 0.5

        for beacon in beacons {
            let r = rank(opcode: beacon.privacyOpcode, childTag: beacon.childProtectionTag)
            if r == 0 || beacon.rssiDbm < config.minRssiDbm { continue }
            if let dist = beacon.distanceMeters, dist > config.maxRangeMeters { continue }

            let effectiveOp: UInt8 = beacon.privacyOpcode == 0x00 ? 0x01 : beacon.privacyOpcode

            guard let bearing = beacon.bearingDeg else {
                // Fail-closed fallback when no AoA/UWB bearing is present
                for i in faces.indices {
                    let cur = rank(opcode: decisions[i].privacyOpcode, childTag: decisions[i].childProtectionTag)
                    if !decisions[i].shouldRedact || r > cur {
                        decisions[i].shouldRedact = true
                        decisions[i].privacyOpcode = effectiveOp
                        decisions[i].childProtectionTag = decisions[i].childProtectionTag || beacon.childProtectionTag
                        if decisions[i].reason == .none {
                            decisions[i].reason = .omniFallback
                        }
                    }
                }
                continue
            }

            if abs(bearing) > (halfFov + tolerance) { continue }

            let matchingIndices = faces.indices.filter { i in
                let faceBearing = xToBearing(xNorm: faces[i].xCenterNorm, hfovDeg: hfov)
                let faceHalfDeg = (faces[i].widthNorm * 0.5) * hfov
                return abs(faceBearing - bearing) <= (tolerance + faceHalfDeg)
            }
            guard !matchingIndices.isEmpty else { continue }
            let reason: BbMatchReason = matchingIndices.count == 1 ? .bearingDirect : .bearingAmbiguous

            for i in matchingIndices {
                let faceBearing = xToBearing(xNorm: faces[i].xCenterNorm, hfovDeg: hfov)
                let err = abs(faceBearing - bearing)
                let cur = rank(opcode: decisions[i].privacyOpcode, childTag: decisions[i].childProtectionTag)
                if !decisions[i].shouldRedact || r > cur {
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
