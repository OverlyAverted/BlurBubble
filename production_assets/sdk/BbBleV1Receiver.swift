// BbBleV1Receiver.swift — Drop-in iOS / macOS / visionOS BLE Central Receiver for BB-BLE-v1.
// Scans BOTH 0xFE69 (12B Compact Service Data) and 0xFD70 (28B Extended AD Manufacturer Data),
// verifies CRC-16/MODBUS via BbBleV1Decoder, enforces RSSI proximity gating (>= -70 dBm),
// maintains an expiring dedup cache (no persistent tracking), and exposes a CoreImage blur helper.
//
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

import Foundation
import CoreBluetooth
import CoreImage

public struct BbActiveOptOutSignal: Sendable {
    public let tokenHex: String
    public let format: BbBleV1Format
    public let privacyLevel: BbBleV1PrivacyLevel
    public let childProtectionAdvisory: Bool
    public let emergencyOverride: Bool
    public let rssiDbm: Int
    public let lastSeen: Date
}

public final class BbBleV1Receiver: NSObject, CBCentralManagerDelegate {
    private let serviceFE69 = CBUUID(string: "FE69")
    private let serviceFD70 = CBUUID(string: "FD70")
    private let minRssiDbm: Int
    private let ttlSeconds: TimeInterval
    private let stateQueue = DispatchQueue(label: "io.blurbubble.receiver.state")
    private var centralManager: CBCentralManager?
    private var activeSignals: [String: BbActiveOptOutSignal] = [:]
    private var isScanningRequested = false

    public var onSignalsChanged: (([BbActiveOptOutSignal]) -> Void)?

    public init(minRssiDbm: Int = -70, ttlSeconds: TimeInterval = 10.0) {
        self.minRssiDbm = minRssiDbm
        self.ttlSeconds = ttlSeconds
        super.init()
    }

    public func startScanning() {
        isScanningRequested = true
        if centralManager == nil {
            centralManager = CBCentralManager(
                delegate: self,
                queue: DispatchQueue(label: "io.blurbubble.receiver.ble")
            )
        } else if let manager = centralManager, manager.state == .poweredOn {
            beginBleScan(manager)
        }
    }

    public func stopScanning() {
        isScanningRequested = false
        centralManager?.stopScan()
    }

    private func beginBleScan(_ manager: CBCentralManager) {
        let options: [String: Any] = [CBCentralManagerScanOptionAllowDuplicatesKey: true]
        manager.scanForPeripherals(withServices: [serviceFE69, serviceFD70], options: options)
    }

    public func centralManagerDidUpdateState(_ central: CBCentralManager) {
        if central.state == .poweredOn && isScanningRequested {
            beginBleScan(central)
        }
    }

    public func centralManager(
        _ central: CBCentralManager,
        didDiscover peripheral: CBPeripheral,
        advertisementData: [String: Any],
        rssi RSSI: NSNumber
    ) {
        let rssiValue = RSSI.intValue
        guard rssiValue >= minRssiDbm, rssiValue < 127 else { return }

        // Prefer 12-byte compact 0xFE69 Service Data; fall back to 0xFE69 Manufacturer Data if present.
        var candidateData: Data?
        if let serviceDataMap = advertisementData[CBAdvertisementDataServiceDataKey] as? [CBUUID: Data],
           let compact = serviceDataMap[serviceFE69] {
            candidateData = compact
        } else if let mfg = advertisementData[CBAdvertisementDataManufacturerDataKey] as? Data {
            candidateData = mfg
        }
        guard let data = candidateData else { return }

        let decoded = BbBleV1Decoder.decode(data)
        guard decoded.valid else { return }

        let tokenHex = decoded.ephemeralToken.map { String(format: "%02X", $0) }.joined()
        let level = decoded.privacyLevel ?? .strictBlur
        let entry = BbActiveOptOutSignal(
            tokenHex: tokenHex,
            format: decoded.format,
            privacyLevel: level,
            childProtectionAdvisory: decoded.childProtectionTag,
            emergencyOverride: decoded.emergencyOverride,
            rssiDbm: rssiValue,
            lastSeen: Date()
        )

        var snapshot: [BbActiveOptOutSignal] = []
        stateQueue.sync {
            purgeExpiredLocked()
            activeSignals[tokenHex] = entry
            snapshot = Array(activeSignals.values)
        }
        onSignalsChanged?(snapshot)
    }

    public func activeOptOutSignals() -> [BbActiveOptOutSignal] {
        var result: [BbActiveOptOutSignal] = []
        stateQueue.sync {
            purgeExpiredLocked()
            result = Array(activeSignals.values)
        }
        return result
    }

    public func recommendedPrivacyLevel() -> BbBleV1PrivacyLevel? {
        let active = activeOptOutSignals().filter { $0.privacyLevel != .none || $0.childProtectionAdvisory }
        if active.isEmpty { return nil }
        let strongest = active.max { a, b in
            let rankA = Int(a.privacyLevel.rawValue) + (a.childProtectionAdvisory ? 1 : 0)
            let rankB = Int(b.privacyLevel.rawValue) + (b.childProtectionAdvisory ? 1 : 0)
            return rankA < rankB
        }
        let chosen = strongest?.privacyLevel ?? .strictBlur
        return chosen == .none ? .strictBlur : chosen
    }

    private func purgeExpiredLocked() {
        let cutoff = Date().addingTimeInterval(-ttlSeconds)
        activeSignals = activeSignals.filter { $0.value.lastSeen >= cutoff }
        if activeSignals.count > 32 {
            let sorted = activeSignals.sorted { $0.value.lastSeen > $1.value.lastSeen }.prefix(32)
            activeSignals = Dictionary(uniqueKeysWithValues: sorted.map { ($0.key, $0.value) })
        }
    }

    /// Applies a natural aesthetic Gaussian blur mask over detected face rects in CoreImage.
    public static func applySoftBlur(to image: CIImage, faceRects: [CGRect], radius: Double = 18.0) -> CIImage {
        guard !faceRects.isEmpty else { return image }
        let blurred = image.clampedToExtent().applyingGaussianBlur(sigma: radius).cropped(to: image.extent)
        var result = image
        for rect in faceRects {
            let mask = CIFilter(name: "CIRadialGradient", parameters: [
                "inputCenter": CIVector(x: rect.midX, y: rect.midY),
                "inputRadius0": max(rect.width, rect.height) * 0.45,
                "inputRadius1": max(rect.width, rect.height) * 0.65,
                "inputColor0": CIColor(red: 1, green: 1, blue: 1, alpha: 1),
                "inputColor1": CIColor(red: 0, green: 0, blue: 0, alpha: 0),
            ])?.outputImage?.cropped(to: image.extent)
            if let maskImage = mask,
               let blended = CIFilter(name: "CIBlendWithMask", parameters: [
                   kCIInputImageKey: blurred,
                   kCIInputBackgroundImageKey: result,
                   kCIInputMaskImageKey: maskImage,
               ])?.outputImage {
                result = blended
            }
        }
        return result
    }
}
