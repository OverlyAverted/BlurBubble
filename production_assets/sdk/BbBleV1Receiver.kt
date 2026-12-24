// BbBleV1Receiver.kt — Drop-in Android / Wear OS / CameraX BLE Central Receiver for BB-BLE-v1.
// Scans BOTH 0xFE69 (12B Compact Service Data) and 0xFD70 (28B Extended AD frame),
// verifies CRC-16/MODBUS via BbBleV1Decoder, enforces RSSI proximity gating (>= -70 dBm),
// and maintains an expiring bounded token cache (zero persistent tracking).
//
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

package io.blurbubble.protocol

import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.ParcelUuid
import java.util.concurrent.ConcurrentHashMap

data class BbActiveOptOutSignal(
    val tokenHex: String,
    val format: BbBleV1Format,
    val privacyOpcode: Int,
    val childProtectionAdvisory: Boolean,
    val emergencyOverride: Boolean,
    val rssiDbm: Int,
    val lastSeenMs: Long
)

class BbBleV1Receiver(
    private val context: Context,
    private val minRssiDbm: Int = -70,
    private val ttlMs: Long = 10_000L,
    private val maxTracked: Int = 32
) {
    private val uuidFE69 = ParcelUuid.fromString("0000FE69-0000-1000-8000-00805F9B34FB")
    private val uuidFD70 = ParcelUuid.fromString("0000FD70-0000-1000-8000-00805F9B34FB")
    private val activeSignals = ConcurrentHashMap<String, BbActiveOptOutSignal>()
    private var scanning = false

    var onSignalsChanged: ((List<BbActiveOptOutSignal>) -> Unit)? = null

    private val scanCallback = object : ScanCallback() {
        override fun onScanResult(callbackType: Int, result: ScanResult) {
            if (result.rssi < minRssiDbm) return
            val record = result.scanRecord ?: return

            val compact = record.getServiceData(uuidFE69)
            val frame = when {
                compact != null && compact.size == 12 -> BbBleV1Decoder.decode(compact)
                record.bytes != null && record.bytes.size >= 28 ->
                    BbBleV1Decoder.decode(record.bytes.copyOfRange(0, 28))
                else -> return
            }
            if (!frame.valid) return

            val tokenHex = frame.ephemeralToken.joinToString("") { "%02X".format(it) }
            val now = System.currentTimeMillis()
            purgeExpired(now)

            if (activeSignals.size >= maxTracked && !activeSignals.containsKey(tokenHex)) {
                val oldestKey = activeSignals.minByOrNull { it.value.lastSeenMs }?.key
                if (oldestKey != null) activeSignals.remove(oldestKey)
            }

            activeSignals[tokenHex] = BbActiveOptOutSignal(
                tokenHex = tokenHex,
                format = frame.format,
                privacyOpcode = frame.privacyOpcode ?: 0x01,
                childProtectionAdvisory = frame.childProtectionTag,
                emergencyOverride = frame.emergencyOverride,
                rssiDbm = result.rssi,
                lastSeenMs = now
            )
            onSignalsChanged?.invoke(activeOptOutSignals())
        }
    }

    @SuppressLint("MissingPermission")
    fun startScanning(): Boolean {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val scanner = manager?.adapter?.bluetoothLeScanner ?: return false
        if (scanning) return true

        val filters = listOf(
            ScanFilter.Builder().setServiceUuid(uuidFE69).build(),
            ScanFilter.Builder().setServiceUuid(uuidFD70).build()
        )
        val settings = ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_POWER)
            .setReportDelay(0)
            .build()

        scanner.startScan(filters, settings, scanCallback)
        scanning = true
        return true
    }

    @SuppressLint("MissingPermission")
    fun stopScanning() {
        if (!scanning) return
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        manager?.adapter?.bluetoothLeScanner?.stopScan(scanCallback)
        scanning = false
    }

    fun activeOptOutSignals(): List<BbActiveOptOutSignal> {
        purgeExpired(System.currentTimeMillis())
        return activeSignals.values.toList()
    }

    fun recommendedPrivacyOpcode(): Int? {
        val eligible = activeOptOutSignals().filter { it.privacyOpcode != 0x00 || it.childProtectionAdvisory }
        if (eligible.isEmpty()) return null
        val strongest = eligible.maxByOrNull { it.privacyOpcode + (if (it.childProtectionAdvisory) 1 else 0) }
        val opcode = strongest?.privacyOpcode ?: 0x01
        return if (opcode == 0x00) 0x01 else opcode
    }

    private fun purgeExpired(nowMs: Long) {
        activeSignals.entries.removeIf { (nowMs - it.value.lastSeenMs) > ttlMs }
    }
}
