// BbBleV1Decoder.kt — Zero-dependency JVM/Android reference decoder for BB-BLE-v1.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

package io.blurbubble.protocol

enum class BbBleV1Format { UNKNOWN, COMPACT_12B_FE69, EXTENDED_28B_FD70 }

data class BbBleV1Frame(
    val valid: Boolean,
    val format: BbBleV1Format,
    val version: Int? = null,
    val emergencyOverride: Boolean = false,
    val childProtectionTag: Boolean = false,
    val privacyOpcode: Int? = null,
    val ephemeralToken: ByteArray = ByteArray(0),
    val crcValid: Boolean? = null
)

object BbBleV1Decoder {
    fun crc16Modbus(bytes: ByteArray, length: Int = bytes.size): Int {
        var crc = 0xFFFF
        for (i in 0 until length) {
            crc = crc xor (bytes[i].toInt() and 0xFF)
            repeat(8) {
                crc = if ((crc and 0x0001) != 0) (crc ushr 1) xor 0xA001 else crc ushr 1
            }
        }
        return crc and 0xFFFF
    }

    fun decode(bytes: ByteArray): BbBleV1Frame {
        if (bytes.size == 12) {
            val version = bytes[0].toInt() and 0xFF
            val flags = bytes[1].toInt() and 0xFF
            val receivedCrc = (bytes[10].toInt() and 0xFF) or ((bytes[11].toInt() and 0xFF) shl 8)
            val expectedCrc = crc16Modbus(bytes, 10)
            val crcOk = receivedCrc == expectedCrc
            return BbBleV1Frame(
                valid = version == 0x01 && crcOk,
                format = BbBleV1Format.COMPACT_12B_FE69,
                version = version,
                emergencyOverride = (flags and 0x01) != 0,
                childProtectionTag = (flags and 0x02) != 0,
                privacyOpcode = (flags ushr 2) and 0x07,
                ephemeralToken = bytes.copyOfRange(2, 10),
                crcValid = crcOk
            )
        }
        if (bytes.size == 28 &&
            (bytes[5].toInt() and 0xFF) == 0x70 &&
            (bytes[6].toInt() and 0xFF) == 0xFD &&
            (bytes[9].toInt() and 0xFF) == 0xBB &&
            (bytes[10].toInt() and 0xFF) == 0x04
        ) {
            return BbBleV1Frame(
                valid = true,
                format = BbBleV1Format.EXTENDED_28B_FD70,
                ephemeralToken = bytes.copyOfRange(12, 28)
            )
        }
        return BbBleV1Frame(valid = false, format = BbBleV1Format.UNKNOWN)
    }
}
