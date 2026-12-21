package com.blurbubble.shield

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
import java.util.UUID

@CapacitorPlugin(name = "BlurBubbleBleBridge")
class BlurBubbleBleCapacitorPlugin : Plugin() {
    private var advertiser: BluetoothLeAdvertiser? = null
    private val serviceUuid = ParcelUuid(UUID.fromString("0000FE69-0000-1000-8000-00805F9B34FB"))

    private val advertiseCallback = object : AdvertiseCallback() {}

    @PluginMethod
    fun isHardwareSupported(call: PluginCall) {
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val supported = manager?.adapter?.bluetoothLeAdvertiser != null
        call.resolve(JSObject().put("supported", supported))
    }

    @PluginMethod
    fun startSignal(call: PluginCall) {
        val hex = call.getString("compactFrameHex")?.replace(" ", "") ?: run {
            call.reject("compactFrameHex is required")
            return
        }
        val payload = ByteArray(hex.length / 2) { i ->
            hex.substring(i * 2, i * 2 + 2).toInt(16).toByte()
        }
        val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        advertiser = manager?.adapter?.bluetoothLeAdvertiser
        if (advertiser == null) {
            call.reject("BLE peripheral advertising unsupported on this device")
            return
        }

        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
            .setConnectable(false)
            .build()

        val data = AdvertiseData.Builder()
            .addServiceUuid(serviceUuid)
            .addServiceData(serviceUuid, payload)
            .setIncludeDeviceName(false)
            .build()

        try {
            advertiser?.stopAdvertising(advertiseCallback)
            advertiser?.startAdvertising(settings, data, advertiseCallback)
            call.resolve(JSObject().put("started", true))
        } catch (err: SecurityException) {
            call.reject("BLUETOOTH_ADVERTISE permission required: ${err.message}")
        }
    }

    @PluginMethod
    fun stopSignal(call: PluginCall) {
        try {
            advertiser?.stopAdvertising(advertiseCallback)
        } catch (_: SecurityException) {}
        call.resolve(JSObject().put("stopped", true))
    }
}
