package com.blurbubble.shield.plugins

import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.net.wifi.WifiManager
import android.os.ParcelUuid
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.util.concurrent.ConcurrentHashMap

/**
 * Drop-in Capacitor Android Plugin for BlurBubble BB-BLE-v1 (TX Advertiser + RX Scanner).
 * Exposed in JavaScript as Capacitor.Plugins.BlurBubbleBleBridge.
 */
@CapacitorPlugin(name = "BlurBubbleBleBridge")
class BlurBubbleBleCapacitorPlugin : Plugin() {

    private val uuidFE69 = ParcelUuid.fromString("0000FE69-0000-1000-8000-00805F9B34FB")
    private val uuidFD70 = ParcelUuid.fromString("0000FD70-0000-1000-8000-00805F9B34FB")
    private var advertiser: BluetoothLeAdvertiser? = null
    private var isAdvertising = false
    private var isScanning = false
    private var includeAllNearby = false
    private var minRssiDbm = -70
    private val ttlMs = 10_000L
    private val nearbySignals = ConcurrentHashMap<String, JSObject>()
    private val lastSeenMap = ConcurrentHashMap<String, Long>()
    private val nearbyDevices = ConcurrentHashMap<String, JSObject>()
    private val nearbyDeviceLastSeen = ConcurrentHashMap<String, Long>()
    private val wifiScanTimestamps = ArrayDeque<Long>()

    @PluginMethod
    fun isHardwareSupported(call: PluginCall) {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val adapter = manager?.adapter
        val supported = adapter != null && adapter.isMultipleAdvertisementSupported
        val ret = JSObject()
        ret.put("supported", supported)
        ret.put("supportsRxScanner", adapter?.bluetoothLeScanner != null)
        ret.put("supportsAllNearbyScan", adapter?.bluetoothLeScanner != null)
        ret.put("supportsWifiScan", true)
        ret.put("protocolId", "BB-BLE-v1")
        call.resolve(ret)
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    fun startSignal(call: PluginCall) {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val adapter = manager?.adapter
        if (adapter == null || !adapter.isEnabled) {
            call.reject("Bluetooth is disabled or unavailable on this Android device.")
            return
        }

        val leAdvertiser = adapter.bluetoothLeAdvertiser
        if (leAdvertiser == null) {
            call.reject("Device chipset does not support BLE Peripheral Advertising.")
            return
        }

        val compactHex = call.getString("compactFrameHex") ?: ""
        val payloadBytes = hexToBytes(compactHex) ?: ByteArray(0)

        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_POWER)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
            .setConnectable(false)
            .build()

        val dataBuilder = AdvertiseData.Builder()
            .addServiceUuid(uuidFE69)
            .setIncludeDeviceName(false)
        if (payloadBytes.isNotEmpty()) {
            dataBuilder.addServiceData(uuidFE69, payloadBytes)
        }

        advertiser = leAdvertiser
        if (isAdvertising) {
            leAdvertiser.stopAdvertising(advertiseCallback)
        }
        leAdvertiser.startAdvertising(settings, dataBuilder.build(), advertiseCallback)

        val ret = JSObject()
        ret.put("started", true)
        ret.put("serviceUuid", "0xFE69")
        call.resolve(ret)
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    fun stopSignal(call: PluginCall) {
        if (isAdvertising && advertiser != null) {
            advertiser?.stopAdvertising(advertiseCallback)
            isAdvertising = false
        }
        val ret = JSObject()
        ret.put("stopped", true)
        call.resolve(ret)
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    fun startScanning(call: PluginCall) {
        minRssiDbm = call.getInt("minRssiDbm") ?: -70
        includeAllNearby = call.getBoolean("includeAllNearby") ?: false
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val scanner = manager?.adapter?.bluetoothLeScanner
        if (scanner == null) {
            call.reject("BLE Scanner unavailable on this Android device.")
            return
        }
        if (isScanning) {
            scanner.stopScan(scanCallback)
            isScanning = false
        }
        val filters = if (includeAllNearby) {
            emptyList()
        } else {
            listOf(
                ScanFilter.Builder().setServiceUuid(uuidFE69).build(),
                ScanFilter.Builder().setServiceUuid(uuidFD70).build()
            )
        }
        val settings = ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_POWER)
            .setReportDelay(0)
            .build()
        scanner.startScan(filters, settings, scanCallback)
        isScanning = true
        val ret = JSObject()
        ret.put("scanning", true)
        ret.put("minRssiDbm", minRssiDbm)
        ret.put("includeAllNearby", includeAllNearby)
        call.resolve(ret)
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    fun stopScanning(call: PluginCall) {
        if (isScanning) {
            val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
            manager?.adapter?.bluetoothLeScanner?.stopScan(scanCallback)
            isScanning = false
        }
        val ret = JSObject()
        ret.put("stopped", true)
        call.resolve(ret)
    }

    @PluginMethod
    fun getNearbyOptOutSignals(call: PluginCall) {
        val now = System.currentTimeMillis()
        lastSeenMap.entries.removeIf { (token, ts) ->
            val expired = (now - ts) > ttlMs
            if (expired) nearbySignals.remove(token)
            expired
        }
        val arr = JSArray()
        for (item in nearbySignals.values) {
            arr.put(item)
        }
        val ret = JSObject()
        ret.put("signals", arr)
        ret.put("shouldBlur", arr.length() > 0)
        call.resolve(ret)
    }

    @PluginMethod
    fun getNearbyDevices(call: PluginCall) {
        val now = System.currentTimeMillis()
        nearbyDeviceLastSeen.entries.removeIf { (id, ts) ->
            val expired = (now - ts) > 30_000L
            if (expired) nearbyDevices.remove(id)
            expired
        }
        val arr = JSArray()
        for (item in nearbyDevices.values) {
            arr.put(item)
        }
        val ret = JSObject()
        ret.put("devices", arr)
        call.resolve(ret)
    }

    @SuppressLint("MissingPermission")
    @Suppress("DEPRECATION")
    @PluginMethod
    fun getNearbyWifiNetworks(call: PluginCall) {
        val wifiManager = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
        if (wifiManager == null) {
            val ret = JSObject()
            ret.put("supported", false)
            ret.put("throttled", false)
            ret.put("nextScanAvailableInSec", 0)
            ret.put("networks", JSArray())
            ret.put("reason", "Wi-Fi hardware service unavailable.")
            call.resolve(ret)
            return
        }

        val now = System.currentTimeMillis()
        val windowMs = 120_000L // Android foreground throttle: 4 scans per 2 minutes
        while (wifiScanTimestamps.isNotEmpty() && (now - wifiScanTimestamps.first()) > windowMs) {
            wifiScanTimestamps.removeFirst()
        }

        val forceRefresh = call.getBoolean("forceRefresh") ?: false
        var throttled = false
        var nextInSec = 0
        if (forceRefresh) {
            if (wifiScanTimestamps.size < 4) {
                val started = wifiManager.startScan()
                if (started) {
                    wifiScanTimestamps.addLast(now)
                } else {
                    throttled = true
                    nextInSec = 30
                }
            } else {
                throttled = true
                val remainingMs = windowMs - (now - wifiScanTimestamps.first())
                nextInSec = ((remainingMs + 999L) / 1000L).toInt().coerceAtLeast(1)
            }
        }

        val networks = JSArray()
        val results = wifiManager.scanResults ?: emptyList()
        for (sr in results.take(80)) {
            val obj = JSObject()
            obj.put("ssid", sr.SSID ?: "")
            obj.put("bssid", sr.BSSID ?: "")
            obj.put("rssiDbm", sr.level)
            obj.put("security", sr.capabilities ?: "")
            val ageMs = (android.os.SystemClock.elapsedRealtime() * 1000L - sr.timestamp) / 1000L
            obj.put("ageSeconds", (ageMs / 1000L).coerceAtLeast(0L))
            networks.put(obj)
        }

        val ret = JSObject()
        ret.put("supported", true)
        ret.put("throttled", throttled)
        ret.put("nextScanAvailableInSec", nextInSec)
        ret.put("networks", networks)
        call.resolve(ret)
    }

    private val advertiseCallback = object : AdvertiseCallback() {
        override fun onStartSuccess(settingsInEffect: AdvertiseSettings) {
            isAdvertising = true
        }

        override fun onStartFailure(errorCode: Int) {
            isAdvertising = false
        }
    }

    private val scanCallback = object : ScanCallback() {
        override fun onScanResult(callbackType: Int, result: ScanResult) {
            val record = result.scanRecord
            if (includeAllNearby && record != null) {
                val uuidArr = JSArray()
                val seenUuids = mutableSetOf<String>()
                val svcDataObj = JSObject()
                record.serviceUuids?.forEach {
                    val uStr = it.uuid.toString()
                    if (seenUuids.add(uStr)) uuidArr.put(uStr)
                }
                record.serviceData?.forEach { (uuid, bytes) ->
                    val uStr = uuid.uuid.toString()
                    if (seenUuids.add(uStr)) uuidArr.put(uStr)
                    svcDataObj.put(uStr, bytes.take(28).joinToString("") { "%02X".format(it) })
                }
                val companyIds = JSArray()
                val mfgObj = JSObject()
                val mfgSparse = record.manufacturerSpecificData
                if (mfgSparse != null) {
                    for (i in 0 until mfgSparse.size()) {
                        val cid = mfgSparse.keyAt(i)
                        val body = mfgSparse.valueAt(i) ?: continue
                        companyIds.put(cid)
                        mfgObj.put("0x%04X".format(cid), body.take(26).joinToString("") { "%02X".format(it) })
                    }
                }
                val id = result.device?.address ?: return
                val devObj = JSObject()
                devObj.put("id", id)
                devObj.put("localName", record.deviceName ?: result.device?.name ?: "")
                devObj.put("rssiDbm", result.rssi)
                devObj.put("serviceUuids", uuidArr)
                devObj.put("manufacturerCompanyIds", companyIds)
                devObj.put("manufacturerDataHexById", mfgObj)
                devObj.put("serviceDataHexByUuid", svcDataObj)
                devObj.put("lastSeenEpochSec", System.currentTimeMillis() / 1000.0)
                if (nearbyDevices.size > 150) {
                    val nowClean = System.currentTimeMillis()
                    nearbyDeviceLastSeen.entries.removeIf { (k, ts) ->
                        val exp = (nowClean - ts) > 30_000L
                        if (exp) nearbyDevices.remove(k)
                        exp
                    }
                }
                nearbyDevices[id] = devObj
                nearbyDeviceLastSeen[id] = System.currentTimeMillis()
            }

            if (result.rssi < minRssiDbm) return
            val bytes = record?.getServiceData(uuidFE69) ?: return
            if (bytes.size != 12) return
            val version = bytes[0].toInt() and 0xFF
            if (version != 0x01) return
            val rxCrc = (bytes[10].toInt() and 0xFF) or ((bytes[11].toInt() and 0xFF) shl 8)
            if (rxCrc != crc16Modbus(bytes, 10)) return

            val flags = bytes[1].toInt() and 0xFF
            val opcode = (flags ushr 2) and 0x07
            val childTag = (flags and 0x02) != 0
            if (opcode == 0x00 && !childTag) return

            val tokenHex = bytes.copyOfRange(2, 10).joinToString("") { "%02X".format(it) }
            val obj = JSObject()
            obj.put("tokenHex", tokenHex)
            obj.put("privacyOpcode", opcode)
            obj.put("childProtectionTag", childTag)
            obj.put("emergencyOverride", (flags and 0x01) != 0)
            obj.put("rssiDbm", result.rssi)
            obj.put("lastSeenEpochSec", System.currentTimeMillis() / 1000.0)

            nearbySignals[tokenHex] = obj
            lastSeenMap[tokenHex] = System.currentTimeMillis()
            notifyListeners("optOutSignalDetected", obj)
        }
    }

    private fun crc16Modbus(bytes: ByteArray, length: Int): Int {
        var crc = 0xFFFF
        for (i in 0 until length) {
            crc = crc xor (bytes[i].toInt() and 0xFF)
            repeat(8) {
                crc = if ((crc and 0x0001) != 0) (crc ushr 1) xor 0xA001 else crc ushr 1
            }
        }
        return crc and 0xFFFF
    }

    private fun hexToBytes(hex: String): ByteArray? {
        val clean = hex.replace(" ", "")
        if (clean.length < 2 || clean.length % 2 != 0) return null
        return try {
            ByteArray(clean.length / 2) { i ->
                clean.substring(i * 2, i * 2 + 2).toInt(16).toByte()
            }
        } catch (_: NumberFormatException) {
            null
        }
    }
}
