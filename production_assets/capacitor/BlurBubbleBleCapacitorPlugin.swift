import Foundation
import Capacitor
import CoreBluetooth

/// Drop-in Capacitor Plugin for iOS App (register in ios/App/App/Plugins or MyViewController)
/// Exposed in JavaScript as Capacitor.Plugins.BlurBubbleBleBridge
@objc(BlurBubbleBleCapacitorPlugin)
public class BlurBubbleBleCapacitorPlugin: CAPPlugin, CAPBridgedPlugin, CBPeripheralManagerDelegate {
    public let identifier = "BlurBubbleBleCapacitorPlugin"
    public let jsName = "BlurBubbleBleBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isHardwareSupported", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startSignal", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopSignal", returnType: CAPPluginReturnPromise),
    ]

    private var peripheralManager: CBPeripheralManager?
    private var isAdvertising = false
    private let serviceUUID = CBUUID(string: "FE69")
    private var currentHexPayload: String = ""

    @objc func isHardwareSupported(_ call: CAPPluginCall) {
        let auth = CBPeripheralManager.authorization
        call.resolve([
            "supported": auth != .denied && auth != .restricted
        ])
    }

    @objc func startSignal(_ call: CAPPluginCall) {
        let compactHex = call.getString("compactFrameHex") ?? ""
        self.currentHexPayload = compactHex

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
        let payloadData = hexStringToData(currentHexPayload) ?? Data("BB_RFC9402".utf8)
        let adData: [String: Any] = [
            CBAdvertisementDataServiceUUIDsKey: [serviceUUID],
            CBAdvertisementDataLocalNameKey: "BlurBubble_Shield",
            CBAdvertisementDataManufacturerDataKey: payloadData
        ]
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
