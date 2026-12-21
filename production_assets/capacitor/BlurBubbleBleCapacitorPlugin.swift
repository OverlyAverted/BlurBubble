import Foundation
import Capacitor
import CoreBluetooth

@objc(BlurBubbleBleBridge)
public class BlurBubbleBleCapacitorPlugin: CAPPlugin, CBPeripheralManagerDelegate {
    private var peripheralManager: CBPeripheralManager?
    private var activeFrameData: Data?
    private let serviceUUID = CBUUID(string: "FE69")

    @objc func isHardwareSupported(_ call: CAPPluginCall) {
        let supported = peripheralManager?.state != .unsupported
        call.resolve(["supported": supported])
    }

    @objc func startSignal(_ call: CAPPluginCall) {
        guard let hex = call.getString("compactFrameHex") else {
            call.reject("compactFrameHex is required")
            return
        }
        let cleaned = hex.replacingOccurrences(of: " ", with: "")
        activeFrameData = Data(stride(from: 0, to: cleaned.count, by: 2).compactMap { idx in
            let start = cleaned.index(cleaned.startIndex, offsetBy: idx)
            let end = cleaned.index(start, offsetBy: 2, limitedBy: cleaned.endIndex) ?? cleaned.endIndex
            return UInt8(cleaned[start..<end], radix: 16)
        })

        if peripheralManager == nil {
            peripheralManager = CBPeripheralManager(delegate: self, queue: nil)
        } else if peripheralManager?.state == .poweredOn {
            startAdvertising()
        }
        call.resolve(["started": true])
    }

    @objc func stopSignal(_ call: CAPPluginCall) {
        peripheralManager?.stopAdvertising()
        call.resolve(["stopped": true])
    }

    public func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        if peripheral.state == .poweredOn, activeFrameData != nil {
            startAdvertising()
        }
    }

    private func startAdvertising() {
        guard let manager = peripheralManager, let payload = activeFrameData else { return }
        manager.stopAdvertising()
        manager.startAdvertising([
            CBAdvertisementDataServiceUUIDsKey: [serviceUUID],
            CBAdvertisementDataServiceDataKey: [serviceUUID: payload],
            CBAdvertisementDataLocalNameKey: "BB-9402"
        ])
    }
}
