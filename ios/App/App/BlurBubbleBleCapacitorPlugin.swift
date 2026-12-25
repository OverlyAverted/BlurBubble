import Foundation
import Capacitor
import CoreBluetooth

/// Drop-in Capacitor Plugin for iOS App (TX Broadcaster + RX Central Scanner for BB-BLE-v1).
/// Exposed in JavaScript as Capacitor.Plugins.BlurBubbleBleBridge.
@objc(BlurBubbleBleCapacitorPlugin)
public class BlurBubbleBleCapacitorPlugin: CAPPlugin, CAPBridgedPlugin, CBPeripheralManagerDelegate, CBCentralManagerDelegate {
    public let identifier = "BlurBubbleBleCapacitorPlugin"
    public let jsName = "BlurBubbleBleBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isHardwareSupported", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startSignal", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopSignal", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startScanning", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopScanning", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getNearbyOptOutSignals", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getNearbyDevices", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getNearbyWifiNetworks", returnType: CAPPluginReturnPromise),
    ]

    private var peripheralManager: CBPeripheralManager?
    private var centralManager: CBCentralManager?
    private var isAdvertising = false
    private var isScanningRequested = false
    private let serviceFE69 = CBUUID(string: "FE69")
    private let serviceFD70 = CBUUID(string: "FD70")
    private var currentHexPayload: String = ""
    private var minRssiDbm: Int = -70
    private let ttlSeconds: TimeInterval = 10.0
    private var includeAllNearby: Bool = false
    private var nearbySignals: [String: [String: Any]] = [:]
    private var nearbyDevices: [String: [String: Any]] = [:]
    private let stateQueue = DispatchQueue(label: "com.blurbubble.ble.cache")

    // MARK: - Hardware Capability & Transmit (TX)

    @objc func isHardwareSupported(_ call: CAPPluginCall) {
        let auth = CBPeripheralManager.authorization
        call.resolve([
            "supported": auth != .denied && auth != .restricted,
            "supportsRxScanner": true,
            "supportsAllNearbyScan": true,
            "supportsWifiScan": false,
            "protocolId": "BB-BLE-v1"
        ])
    }

    @objc func startSignal(_ call: CAPPluginCall) {
        self.currentHexPayload = call.getString("compactFrameHex") ?? ""
        if peripheralManager == nil {
            peripheralManager = CBPeripheralManager(delegate: self, queue: nil)
        }
        beginAdvertising()
        call.resolve([
            "started": true,
            "serviceUuid": "0xFE69"
        ])
    }

    @objc func stopSignal(_ call: CAPPluginCall) {
        if let manager = peripheralManager, isAdvertising {
            manager.stopAdvertising()
            isAdvertising = false
        }
        call.resolve(["stopped": true])
    }

    private func beginAdvertising() {
        guard let manager = peripheralManager, manager.state == .poweredOn else { return }
        let payloadData = hexStringToData(currentHexPayload) ?? Data()
        var adData: [String: Any] = [
            CBAdvertisementDataServiceUUIDsKey: [serviceFE69],
            CBAdvertisementDataLocalNameKey: "BB-Tag",
        ]
        if !payloadData.isEmpty {
            adData[CBAdvertisementDataManufacturerDataKey] = payloadData
        }
        manager.stopAdvertising()
        manager.startAdvertising(adData)
        isAdvertising = true
    }

    public func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        if peripheral.state == .poweredOn && !currentHexPayload.isEmpty {
            beginAdvertising()
        } else if peripheral.state != .poweredOn {
            isAdvertising = false
        }
    }

    // MARK: - Central Scanner / Receiver (RX)

    @objc func startScanning(_ call: CAPPluginCall) {
        if let gate = call.getInt("minRssiDbm") {
            minRssiDbm = gate
        }
        includeAllNearby = call.getBool("includeAllNearby") ?? false
        isScanningRequested = true
        let services: [CBUUID]? = includeAllNearby ? nil : [serviceFE69, serviceFD70]
        if centralManager == nil {
            centralManager = CBCentralManager(delegate: self, queue: DispatchQueue(label: "com.blurbubble.ble.scan"))
        } else if let manager = centralManager, manager.state == .poweredOn {
            manager.stopScan()
            manager.scanForPeripherals(
                withServices: services,
                options: [CBCentralManagerScanOptionAllowDuplicatesKey: true]
            )
        }
        call.resolve(["scanning": true, "minRssiDbm": minRssiDbm, "includeAllNearby": includeAllNearby])
    }

    @objc func stopScanning(_ call: CAPPluginCall) {
        isScanningRequested = false
        centralManager?.stopScan()
        call.resolve(["stopped": true])
    }

    @objc func getNearbyOptOutSignals(_ call: CAPPluginCall) {
        var results: [[String: Any]] = []
        stateQueue.sync {
            let now = Date().timeIntervalSince1970
            nearbySignals = nearbySignals.filter {
                let ts = $0.value["lastSeenEpochSec"] as? TimeInterval ?? 0
                return (now - ts) <= ttlSeconds
            }
            results = Array(nearbySignals.values)
        }
        call.resolve([
            "signals": results,
            "shouldBlur": !results.isEmpty
        ])
    }

    @objc func getNearbyDevices(_ call: CAPPluginCall) {
        var results: [[String: Any]] = []
        stateQueue.sync {
            let now = Date().timeIntervalSince1970
            nearbyDevices = nearbyDevices.filter {
                let ts = $0.value["lastSeenEpochSec"] as? TimeInterval ?? 0
                return (now - ts) <= 30.0
            }
            results = Array(nearbyDevices.values)
        }
        call.resolve(["devices": results])
    }

    @objc func getNearbyWifiNetworks(_ call: CAPPluginCall) {
        call.resolve([
            "supported": false,
            "throttled": false,
            "nextScanAvailableInSec": 0,
            "networks": [],
            "reason": "Apple iOS blocks third-party apps from scanning nearby Wi-Fi network lists."
        ])
    }

    public func centralManagerDidUpdateState(_ central: CBCentralManager) {
        if central.state == .poweredOn && isScanningRequested {
            let services: [CBUUID]? = includeAllNearby ? nil : [serviceFE69, serviceFD70]
            central.scanForPeripherals(
                withServices: services,
                options: [CBCentralManagerScanOptionAllowDuplicatesKey: true]
            )
        }
    }

    public func centralManager(
        _ central: CBCentralManager,
        didDiscover peripheral: CBPeripheral,
        advertisementData: [String: Any],
        rssi RSSI: NSNumber
    ) {
        let rssiValue = RSSI.intValue
        guard rssiValue < 127 else { return }

        if includeAllNearby {
            var uuidStrings: [String] = []
            if let uuids = advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] {
                uuidStrings = uuids.map { $0.uuidString }
            }
            var svcDataHex: [String: String] = [:]
            if let svcData = advertisementData[CBAdvertisementDataServiceDataKey] as? [CBUUID: Data] {
                for (uuid, data) in svcData {
                    if !uuidStrings.contains(uuid.uuidString) { uuidStrings.append(uuid.uuidString) }
                    svcDataHex[uuid.uuidString] = data.prefix(28).map { String(format: "%02X", $0) }.joined()
                }
            }
            var companyIds: [Int] = []
            var mfgDataHex: [String: String] = [:]
            if let mfg = advertisementData[CBAdvertisementDataManufacturerDataKey] as? Data, mfg.count >= 2 {
                let bytes = [UInt8](mfg)
                let companyId = Int(bytes[0]) | (Int(bytes[1]) << 8)
                companyIds.append(companyId)
                let bodyHex = bytes.dropFirst(2).prefix(26).map { String(format: "%02X", $0) }.joined()
                mfgDataHex[String(format: "0x%04X", companyId)] = bodyHex
            }
            let localName = (advertisementData[CBAdvertisementDataLocalNameKey] as? String) ?? peripheral.name ?? ""
            let devId = peripheral.identifier.uuidString
            let entry: [String: Any] = [
                "id": devId,
                "localName": localName,
                "rssiDbm": rssiValue,
                "serviceUuids": uuidStrings,
                "manufacturerCompanyIds": companyIds,
                "manufacturerDataHexById": mfgDataHex,
                "serviceDataHexByUuid": svcDataHex,
                "lastSeenEpochSec": Date().timeIntervalSince1970
            ]
            stateQueue.async {
                if self.nearbyDevices.count > 150 {
                    let cutoff = Date().timeIntervalSince1970 - 30.0
                    self.nearbyDevices = self.nearbyDevices.filter { ($0.value["lastSeenEpochSec"] as? TimeInterval ?? 0) >= cutoff }
                }
                self.nearbyDevices[devId] = entry
            }
        }

        guard rssiValue >= minRssiDbm else { return }

        var payload: Data?
        if let svcData = advertisementData[CBAdvertisementDataServiceDataKey] as? [CBUUID: Data],
           let compact = svcData[serviceFE69] {
            payload = compact
        } else if let mfg = advertisementData[CBAdvertisementDataManufacturerDataKey] as? Data {
            payload = mfg
        }
        guard let data = payload, data.count == 12 else { return }

        let bytes = [UInt8](data)
        guard bytes[0] == 0x01 else { return }
        let rxCrc = UInt16(bytes[10]) | (UInt16(bytes[11]) << 8)
        guard rxCrc == crc16Modbus(bytes[0..<10]) else { return }

        let flags = bytes[1]
        let opcode = Int((flags >> 2) & 0x07)
        if opcode == 0x00 && (flags & 0x02) == 0 { return }
        let tokenHex = bytes[2..<10].map { String(format: "%02X", $0) }.joined()
        let entry: [String: Any] = [
            "tokenHex": tokenHex,
            "privacyOpcode": opcode,
            "childProtectionTag": (flags & 0x02) != 0,
            "emergencyOverride": (flags & 0x01) != 0,
            "rssiDbm": rssiValue,
            "lastSeenEpochSec": Date().timeIntervalSince1970
        ]
        stateQueue.async {
            self.nearbySignals[tokenHex] = entry
        }
        notifyListeners("optOutSignalDetected", data: entry)
    }

    private func crc16Modbus(_ bytes: ArraySlice<UInt8>) -> UInt16 {
        var crc: UInt16 = 0xFFFF
        for byte in bytes {
            crc ^= UInt16(byte)
            for _ in 0..<8 {
                crc = (crc & 0x0001) != 0 ? (crc >> 1) ^ 0xA001 : (crc >> 1)
            }
        }
        return crc
    }

    private func hexStringToData(_ hex: String) -> Data? {
        let clean = hex.replacingOccurrences(of: " ", with: "")
        guard clean.count >= 2, clean.count % 2 == 0 else { return nil }
        var data = Data(capacity: clean.count / 2)
        var idx = clean.startIndex
        while idx < clean.endIndex {
            let nextIdx = clean.index(idx, offsetBy: 2)
            guard let byte = UInt8(clean[idx..<nextIdx], radix: 16) else { return nil }
            data.append(byte)
            idx = nextIdx
        }
        return data
    }
}
