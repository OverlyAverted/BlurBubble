// BbBleV1Decoder.swift — Foundation-only zero-dependency decoder for BB-BLE-v1.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

import Foundation

public enum BbBleV1PrivacyLevel: UInt8, Sendable {
    case none = 0x00
    case strictBlur = 0x01
    case pixelate = 0x02
    case emoji = 0x03
    case blackBar = 0x04
    case magicRemoval = 0x05
}

public enum BbBleV1Format: String, Sendable {
    case compact12BFE69 = "BB_BLE_V1_COMPACT_12B_0xFE69"
    case extended28BFD70 = "BB_BLE_V1_EXTENDED_28B_0xFD70"
    case unknown = "UNKNOWN"
}

public struct BbBleV1Frame: Sendable {
    public let valid: Bool
    public let format: BbBleV1Format
    public let version: UInt8?
    public let emergencyOverride: Bool
    public let childProtectionTag: Bool
    public let privacyOpcode: UInt8?
    public let privacyLevel: BbBleV1PrivacyLevel?
    public let ephemeralToken: Data
    public let crcValid: Bool?
}

public enum BbBleV1Decoder {
    public static func crc16Modbus(_ bytes: ArraySlice<UInt8>) -> UInt16 {
        var crc: UInt16 = 0xFFFF
        for byte in bytes {
            crc ^= UInt16(byte)
            for _ in 0..<8 {
                if (crc & 0x0001) != 0 {
                    crc = (crc >> 1) ^ 0xA001
                } else {
                    crc >>= 1
                }
            }
        }
        return crc
    }

    public static func decode(_ data: Data) -> BbBleV1Frame {
        let b = [UInt8](data)
        if b.count == 12 {
            let version = b[0]
            let flags = b[1]
            let opcode = (flags >> 2) & 0x07
            let receivedCrc = UInt16(b[10]) | (UInt16(b[11]) << 8)
            let expectedCrc = crc16Modbus(b[0..<10])
            let crcOk = receivedCrc == expectedCrc
            return BbBleV1Frame(
                valid: version == 0x01 && crcOk,
                format: .compact12BFE69,
                version: version,
                emergencyOverride: (flags & 0x01) != 0,
                childProtectionTag: (flags & 0x02) != 0,
                privacyOpcode: opcode,
                privacyLevel: BbBleV1PrivacyLevel(rawValue: opcode) ?? .strictBlur,
                ephemeralToken: Data(b[2..<10]),
                crcValid: crcOk
            )
        }
        if b.count == 28 && b[5] == 0x70 && b[6] == 0xFD && b[9] == 0xBB && b[10] == 0x04 {
            return BbBleV1Frame(
                valid: true,
                format: .extended28BFD70,
                version: nil,
                emergencyOverride: false,
                childProtectionTag: false,
                privacyOpcode: nil,
                privacyLevel: nil,
                ephemeralToken: Data(b[12..<28]),
                crcValid: nil
            )
        }
        return BbBleV1Frame(
            valid: false,
            format: .unknown,
            version: nil,
            emergencyOverride: false,
            childProtectionTag: false,
            privacyOpcode: nil,
            privacyLevel: nil,
            ephemeralToken: Data(),
            crcValid: nil
        )
    }
}
