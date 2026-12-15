package com.blurbubble.shield.plugins

import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.content.Context
import android.os.ParcelUuid
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Drop-in Capacitor Android Plugin for BlurBubble RFC-9402 BLE Peripheral Advertising.
 * Exposed in JavaScript as Capacitor.Plugins.BlurBubbleBleBridge.
 */
@CapacitorPlugin(name = "BlurBubbleBleBridge")
class BlurBubbleBleCapacitorPlugin : Plugin() {

    private val SERVICE_UUID_FE69 = "0000FE69-0000-1000-8000-00805F9B34FB"
    private var advertiser: BluetoothLeAdvertiser? = null
    private var isAdvertising = false

    @PluginMethod
    fun isHardwareSupported(call: PluginCall) {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val adapter = manager?.adapter
        val supported = adapter != null && adapter.isMultipleAdvertisementSupported
        val ret = JSObject()
        ret.put("supported", supported)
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
        val payloadBytes = hexToBytes(compactHex) ?: "BB_RFC9402".toByteArray(Charsets.UTF_8)

        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_POWER)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
            .setConnectable(false)
            .build()

        val data = AdvertiseData.Builder()
            .addServiceUuid(ParcelUuid.fromString(SERVICE_UUID_FE69))
            .addServiceData(ParcelUuid.fromString(SERVICE_UUID_FE69), payloadBytes)
            .setIncludeDeviceName(false)
            .build()

        advertiser = leAdvertiser
        if (isAdvertising) {
            leAdvertiser.stopAdvertising(advertiseCallback)
        }
        leAdvertiser.startAdvertising(settings, data, advertiseCallback)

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

    private val advertiseCallback = object : AdvertiseCallback() {
        override fun onStartSuccess(settingsInEffect: AdvertiseSettings) {
            isAdvertising = true
        }

        override fun onStartFailure(errorCode: Int) {
            isAdvertising = false
        }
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
