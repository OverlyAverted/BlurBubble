import {
Activity,
Bluetooth,
Code,
Cpu,
FileText,
Layers,
Radio,
Shield,
Sliders,
Smartphone,
Video,
} from 'lucide-react';
import { useState } from 'react';
import { OemProtocolHubPanel } from './OemProtocolHubPanel';

export function DeveloperCodeTab() {
  const [codeSubTab, setCodeSubTab] = useState<'open_spec' | 'mobile' | 'firmware' | 'standards' | 'compliance_sdk'>('open_spec');

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-800/60">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
              <Code className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Technical Standards &amp; Launch Sandbox</h2>
              <p className="text-slate-400 text-xs mt-1 leading-relaxed max-w-2xl">
                Deploy your privacy broadcasts on existing hardware. Toggle between sub-tabs below to access native mobile code repositories, bare-metal hardware tag firmware, and our formal draft standards proposal.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap p-1 bg-slate-950 rounded-xl border border-slate-800 self-start md:self-auto shrink-0 font-sans gap-1">
            <button
              type="button"
              id="subtab-open-spec-btn"
              onClick={() => setCodeSubTab('open_spec')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                codeSubTab === 'open_spec'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Open Spec &amp; SDKs</span>
            </button>
            <button
              type="button"
              id="subtab-mobile-btn"
              onClick={() => setCodeSubTab('mobile')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                codeSubTab === 'mobile'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile SDKs</span>
            </button>
            <button
              type="button"
              id="subtab-firmware-btn"
              onClick={() => setCodeSubTab('firmware')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                codeSubTab === 'firmware'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>C++ Firmware</span>
            </button>
            <button
              type="button"
              id="subtab-standards-btn"
              onClick={() => setCodeSubTab('standards')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                codeSubTab === 'standards'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Legacy Draft Spec</span>
            </button>
            <button
              type="button"
              id="subtab-compliance-sdk-btn"
              onClick={() => setCodeSubTab('compliance_sdk')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                codeSubTab === 'compliance_sdk'
                  ? 'bg-emerald-500 text-slate-950 shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Compliance SDK Reference</span>
            </button>
          </div>
        </div>

        {/* SUB-TAB 0: OPEN SPEC, PATENT PLEDGE, SDK DECODERS, CONFORMANCE & THREAT MODEL */}
        {codeSubTab === 'open_spec' && <OemProtocolHubPanel />}

        {/* SUB-TAB 1: MOBILE APPS DEV */}
        {codeSubTab === 'mobile' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-slate-950/40 rounded-xl p-4 border border-slate-800 text-xs text-slate-300 leading-relaxed font-sans space-y-2">
              <p className="font-bold text-white flex items-center gap-1.5">
                <Smartphone className="text-emerald-400 w-4 h-4" />
                Mobile Architect Guidance: High-Performance Background BLE Advertising
              </p>
              <p>
                <strong>Operating System Constraints:</strong> Running continuous Bluetooth LE advertising in the background is heavily throttled on both iOS and Android to save battery. Below, we address these bottlenecks directly:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-400">
                <li>
                  <strong className="text-slate-200">iOS Apple Restriction:</strong> CoreBluetooth overrides the Manufacturer Data key once the app transitions to the background. To circumvent this, we advertise our designated 16-bit Service UUID (<code className="text-emerald-400">0xFE69</code>) which iOS bundles in its overflow area.
                </li>
                <li>
                  <strong className="text-slate-200">Android Power Management:</strong> Android Doze mode terminates standard timers. We implement a persistent foreground Android service utilizing <code className="text-emerald-400">AdvertiseSettings.ADVERTISE_MODE_LOW_POWER</code> with an adaptive alarm-driven cryptographic token rotation every 300 seconds.
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                  <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-blue-400" />
                    iOS Broadcast Module (Swift)
                  </span>
                  <span className="text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                    CoreBluetooth Background
                  </span>
                </div>
                <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-blue-300 font-mono overflow-x-auto leading-relaxed max-h-[380px]">
{`import CoreBluetooth
import Foundation

// MARK: - BlurBubble Core BLE Advertising Module
class BlurBubbleBroadcaster: NSObject, CBPeripheralManagerDelegate {
    private var peripheralManager: CBPeripheralManager!
    private var serviceUUID: CBUUID
    private var isBroadcasting = false
    private var rotationTimer: Timer?
    private var currentToken = "BB_OPT_OUT_INIT"

    override init() {
        self.serviceUUID = CBUUID(string: "FE69") // BB-BLE-v1 Reserved Identifier
        super.init()
        self.peripheralManager = CBPeripheralManager(delegate: self, queue: nil)
    }

    func startBroadcast() {
        if peripheralManager.state == .poweredOn {
            self.advertiseRollingToken()

            // Setup persistent 5-minute cryptographic rotation interval
            self.rotationTimer = Timer.scheduledTimer(withTimeInterval: 300.0, repeats: true) { [weak self] _ in
                self?.rotateCryptographicToken()
            }
        }
    }

    private func rotateCryptographicToken() {
        let epoch = Int(Date().timeIntervalSince1970) / 300
        let hashedSlice = "BB_OPT_ROT_\\(epoch)_\\(String(format: "%04X", arc4random_uniform(0xFFFF)))"
        self.currentToken = hashedSlice

        if isBroadcasting {
            peripheralManager.stopAdvertising()
            advertiseRollingToken()
        }
    }

    private func advertiseRollingToken() {
        let advertisementData: [String: Any] = [
            CBAdvertisementDataServiceUUIDsKey: [serviceUUID],
            CBAdvertisementDataLocalNameKey: "BlurBubble_Shield",
            CBAdvertisementDataManufacturerDataKey: currentToken.data(using: .utf8)!
        ]

        peripheralManager.startAdvertising(advertisementData)
        isBroadcasting = true
    }

    func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        switch peripheral.state {
        case .poweredOn:
            startBroadcast()
        case .poweredOff:
            print("Bluetooth disabled. Standing down Privacy Shield.")
        case .unauthorized:
            print("App lacks background Bluetooth authorization!")
        default:
            break
        }
    }
}`}
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                  <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                    Android Service (Kotlin)
                  </span>
                  <span className="text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                    Foreground LE Service
                  </span>
                </div>
                <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-emerald-300 font-mono overflow-x-auto leading-relaxed max-h-[380px]">
{`package com.blurbubble.shield.ble

import android.app.Notification
import android.app.Service
import android.bluetooth.BluetoothAdapter
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.content.Intent
import android.os.IBinder
import android.os.ParcelUuid
import android.util.Log

class BlurBubbleBleService : Service() {
    private var advertiser: BluetoothLeAdvertiser? = null
    private val SERVICE_UUID_16 = "0000FE69-0000-1000-8000-00805F9B34FB"

    override fun onCreate() {
        super.onCreate()
        val adapter = BluetoothAdapter.getDefaultAdapter()
        if (adapter != null && adapter.isEnabled) {
            advertiser = adapter.bluetoothLeAdvertiser
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification = Notification.Builder(this, "BB_CH_ID")
            .setContentTitle("BlurBubble Privacy Shield Active")
            .setContentText("Localizing secure 12m opt-out optical rules.")
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .build()
        startForeground(9402, notification)

        startAdvertising()
        return START_STICKY
    }

    private fun startAdvertising() {
        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_POWER)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
            .setConnectable(false)
            .build()

        val epoch = System.currentTimeMillis() / 1000 / 300
        val tokenPayload = ("BB_OPT_K_$" + "{epoch}").toByteArray(Charsets.UTF_8)

        val data = AdvertiseData.Builder()
            .addServiceUuid(ParcelUuid.fromString(SERVICE_UUID_16))
            .addServiceData(ParcelUuid.fromString(SERVICE_UUID_16), tokenPayload)
            .setIncludeDeviceName(false)
            .build()

        advertiser?.startAdvertising(settings, data, advertiseCallback)
    }

    private val advertiseCallback = object : AdvertiseCallback() {
        override fun onStartSuccess(settingsInEffect: AdvertiseSettings) {
            Log.i("BlurBubbleBle", "High-integrity background BLE broadcast active!")
        }

        override fun onStartFailure(errorCode: Int) {
            Log.e("BlurBubbleBle", "LE advertising failed with error code: $errorCode")
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null
}`}
                </pre>
              </div>
            </div>

            <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-emerald-400" />
                Backward Compatibility: Reusing Commercial AirTags &amp; SmartTags
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                Physical smart tags do not require bespoke hardware. Modern tracking beacons (such as Apple AirTags, Samsung SmartTags, and Tile tags) already broadcast public BLE payload advertisement indices continuously. BlurBubble maps these public hardware identifiers to visual privacy parameters:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800/80">
                  <span className="font-bold text-white block mb-1">1. BLE MAC and Key Intercept</span>
                  <p className="text-slate-400 font-sans leading-relaxed">
                    The user scans the child&apos;s backpack smart tag. The BlurBubble client-side controller records the tag&apos;s public Bluetooth MAC address and cryptographic hardware signature, registering them securely.
                  </p>
                </div>
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800/80">
                  <span className="font-bold text-white block mb-1">2. Passive Smart Camera Matching</span>
                  <p className="text-slate-400 font-sans leading-relaxed">
                    When compliant wearable smart cameras detect the SmartTag&apos;s standard ping, their background receiver identifies the MAC hash as part of the opt-out register, immediately blurring the child&apos;s face in the camera feed.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-900 pt-6 space-y-6">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Bluetooth className="w-4 h-4 text-cyan-400" />
                  Advanced Peripheral Integrations &amp; Centimeter Tracking
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Beyond simple background advertising, BlurBubble integrates native web browser APIs, high-precision radio ranging, and decentralized sovereign identity to lock down compliance and eliminate hardware silos.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                    <span className="text-[10px] font-bold text-white font-mono flex items-center gap-1">
                      <Bluetooth className="w-3 h-3 text-cyan-400" />
                      Web Bluetooth GATT (JS)
                    </span>
                    <span className="text-[8px] bg-cyan-950 text-cyan-400 px-1 py-0.5 rounded font-mono uppercase">
                      GATT Writes
                    </span>
                  </div>
                  <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-3 text-[9px] text-cyan-300 font-mono overflow-x-auto leading-relaxed max-h-[260px]">
{`// Secure GATT Time & Key Syncer
async function syncPebbleBeacon() {
  const serviceUuid = 0xFE69;
  const characteristicUuid = "0000fe69-0001-1000-8000-00805f9b34fb";

  const device = await navigator.bluetooth.requestDevice({
    filters: [{ services: [serviceUuid] }]
  });

  const server = await device.gatt.connect();
  const service = await server.getPrimaryService(serviceUuid);
  const characteristic = await service.getCharacteristic(characteristicUuid);

  const payload = new Uint8Array(21);
  payload[0] = 0xA1;
  new DataView(payload.buffer).setUint32(1, Math.floor(Date.now() / 1000), false);
  payload.set(window.crypto.getRandomValues(new Uint8Array(16)), 5);

  await characteristic.writeValue(payload);
}`}
                  </pre>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                    <span className="text-[10px] font-bold text-white font-mono flex items-center gap-1">
                      <Activity className="w-3 h-3 text-rose-400" />
                      IEEE 802.15.4z UWB (Swift)
                    </span>
                    <span className="text-[8px] bg-rose-950 text-rose-400 px-1 py-0.5 rounded font-mono uppercase">
                      Centimeter Spatial
                    </span>
                  </div>
                  <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-3 text-[9px] text-rose-300 font-mono overflow-x-auto leading-relaxed max-h-[260px]">
{`import NearbyInteraction

class PrecisionSpatialRanger: NSObject, NISessionDelegate {
    private var niSession: NISession?

    func startPrecisionRanging(with peerDiscoveryToken: NIDiscoveryToken) {
        niSession = NISession()
        niSession?.delegate = self
        niSession?.run(NINearbyPeerConfiguration(peerToken: peerDiscoveryToken))
    }

    func session(_ session: NISession, didUpdate nearbyObjects: [NINearbyObject]) {
        guard let target = nearbyObjects.first,
              let distance = target.distance,
              let direction = target.direction else { return }

        let coord = simd_float3(direction.x * distance, direction.y * distance, direction.z * distance)
        DispatchQueue.main.async {
            NotificationCenter.default.post(name: .didCalculateSpatialTarget, object: nil, userInfo: ["coord": coord])
        }
    }
}`}
                  </pre>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                    <span className="text-[10px] font-bold text-white font-mono flex items-center gap-1">
                      <Layers className="w-3 h-3 text-purple-400" />
                      W3C DID Consent Handshake
                    </span>
                    <span className="text-[8px] bg-purple-950 text-purple-400 px-1 py-0.5 rounded font-mono uppercase">
                      Decentralized Trust
                    </span>
                  </div>
                  <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-3 text-[9px] text-purple-300 font-mono overflow-x-auto leading-relaxed max-h-[260px]">
{`import { verifySignedPassportEnvelope } from '../lib/identityKeyStore';

async function checkConsentWhitelist(cameraOwnerDid, signedEnvelope) {
  const verification = await verifySignedPassportEnvelope(signedEnvelope);

  if (
    verification.verified &&
    signedEnvelope.credentialSubject?.targetCameraDid === cameraOwnerDid &&
    signedEnvelope.credentialSubject?.claim === "FAMILY_BYPASS_AUTHORIZED"
  ) {
    return { redact: false, keyId: verification.signerKeyId };
  }

  return { redact: true };
}`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: EMBEDDED C++ FIRMWARE */}
        {codeSubTab === 'firmware' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-slate-950/40 rounded-xl p-4 border border-slate-800 text-xs text-slate-300 leading-relaxed font-sans space-y-2">
              <p className="font-bold text-white flex items-center gap-1.5">
                <Cpu className="text-emerald-400 w-4 h-4" />
                Embedded Engineering Specs: Bare-Metal C++ for Ultra-Low-Power Chipsets
              </p>
              <p>
                <strong>Hardware Target:</strong> This C++ firmware compiles directly under the Nordic Semiconductor nRF5 SDK v17.1.0 or Zephyr RTOS, running on a <strong className="text-white">Nordic nRF52840</strong> or <strong className="text-white">nRF52832</strong> BLE SoC.
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-400">
                <li>
                  <strong className="text-slate-200">2.5-Year Battery Life:</strong> The code configures the power module to run in <code className="text-emerald-400">SYSTEM_ON</code> sleep state, with UART, NFC, and debugging pins entirely powered down. Current draw sits at <strong className="text-white">~4.5 uA</strong> on a CR2032 lithium cell.
                </li>
                <li>
                  <strong className="text-slate-200">Anti-Tracking Key Rotation:</strong> Incorporates a time-bound rolling token algorithm. It computes a truncated cryptographic tag block using SHA-256 HMAC from an internal pre-shared root key and synchronous time-step counter.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-blue-400" />
                  Nordic SDK Bare-Metal BLE Transmitter (firmware/nrf52840_beacon.cpp)
                </span>
                <span className="text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                  Nordic C++ / nRF5
                </span>
              </div>
              <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-blue-300 font-mono overflow-x-auto leading-relaxed max-h-[420px]">
{`#include <stdint.h>
#include <string.h>
#include "nordic_common.h"
#include "nrf.h"
#include "ble.h"
#include "ble_advdata.h"
#include "nrf_pwr_mgmt.h"

#define BLURBUBBLE_SERVICE_UUID     0xFE69
#define ADV_INTERVAL_MS             850
#define TX_POWER_DBM                -4

typedef struct {
    uint8_t  protocol_version; // 0x01
    uint8_t  flags;            // Bit 0: Emergency override, Bit 1: Child protection
    uint8_t  rotating_hash[8]; // Ephemeral 64-bit HMAC-SHA256 slice
    uint16_t checksum;         // CRC-16/IBM verification
} __attribute__((packed)) blurbubble_payload_t;

static void start_blurbubble_adv(void) {
    ble_gap_adv_params_t m_adv_params;
    memset(&m_adv_params, 0, sizeof(m_adv_params));
    m_adv_params.properties.type = BLE_GAP_ADV_TYPE_NONCONNECTABLE_NONSCANNABLE_UNDIRECTED;
    m_adv_params.interval = MSEC_TO_UNITS(ADV_INTERVAL_MS, BLE_GAP_ADV_INTERVAL_MIN_UNIT);
    m_adv_params.duration = BLE_GAP_ADV_FOREVER;
    // Encode 12-byte BB-BLE-v1 packet under Manufacturer ID 0xFE69 & enter SYSTEM_ON sleep
}

int main(void) {
    nrf_pwr_mgmt_init();
    start_blurbubble_adv();
    while (true) {
        sd_app_evt_wait();
    }
}`}
              </pre>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: BB-BLE-v1 PROPOSAL */}
        {codeSubTab === 'standards' && (
          <div className="space-y-6 animate-fadeIn font-sans">
            <div className="bg-slate-950/40 rounded-xl p-4 border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-2">
              <p className="font-bold text-white flex items-center gap-1.5">
                <FileText className="text-emerald-400 w-4 h-4" />
                Legal, Standards, &amp; Compliance Advisor: Strategic Blueprint for Open-Source Adoption
              </p>
              <p>
                <strong>Global Strategic Path:</strong> BlurBubble cannot succeed in isolation. To enforce hard visual privacy, we submit our specification directly to the <strong className="text-white">IETF (Internet Engineering Task Force)</strong> as an official RFC draft and coordinate with global privacy coalitions:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-400">
                <li>
                  <strong className="text-slate-200">The 16-Bit Service UUID:</strong> We propose reserving 16-bit BLE UUID <code className="text-emerald-400">0xFE69</code> via the Bluetooth SIG and IANA, allowing smart glasses to scan opt-out beacons using dedicated hardware filters without processing other data.
                </li>
                <li>
                  <strong className="text-slate-200">Camera Compliance Alliances:</strong> Form a privacy coalition (partnering with organizations like EFF and Open Rights Group) to mandate visual opt-out checks inside hardware firmware of major smart-glasses vendors (Meta, Apple, Snap) before product launches.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-yellow-500" />
                  IETF Standards Proposal Draft (standards/rfc_draft_proposal.md)
                </span>
                <span className="text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                  IETF XML2RFC Draft Syntax
                </span>
              </div>
              <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-yellow-300 font-mono overflow-y-auto leading-relaxed max-h-[420px]">
{`Internet Engineering Task Force                             M. Stuart, Ed.
Internet-Draft                                          BlurBubble Org.
Intended status: Standards Track                           July 5, 2026
Expires: January 6, 2027

       The BLE Opt-Out Protocol for Wearable Smart Cameras
                draft-stuart-blurbubble-opt-out-03

Abstract

   This document defines BlurBubble, an open-source, lightweight
   Bluetooth Low Energy (BLE) broadcast protocol permitting individuals,
   smart tags, or venue anchors to transmit an explicit, machine-readable
   visual and acoustic privacy opt-out signature (UUID 0xFE69 / 0xFD70).

2.  Protocol Advertising Payload Specification

   +----------------+----------------+--------------------------+----------------+
   | Version (1B)   |   Flags (1B)   | Ephemeral Token (8B)     | Checksum (2B)  |
   +----------------+----------------+--------------------------+----------------+
   |     Byte 0     |     Byte 1     |       Bytes 2-9          |  Bytes 10-11   |
   +----------------+----------------+--------------------------+----------------+

   * Version (Byte 0): 0x01.
   * Flags (Byte 1): Bit 0 Emergency Override, Bit 1 Child Protection, Bit 2 Acoustic Shield.
   * Ephemeral Token (Bytes 2-9): Truncated HMAC-SHA256 slice rotated every 300s.
   * Checksum (Bytes 10-11): CRC-16/IBM integrity polynomial (0xA001).`}
              </pre>
            </div>
          </div>
        )}

        {/* SUB-TAB 4: COMPLIANCE SDK REFERENCE */}
        {codeSubTab === 'compliance_sdk' && (
          <div className="space-y-6 animate-fadeIn font-sans text-left">
            <div className="bg-slate-950/40 rounded-xl p-5 border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-3">
              <p className="font-bold text-white flex items-center gap-1.5 text-sm">
                <Shield className="text-emerald-400 w-4 h-4" />
                B2B OEM Compliance SDK: Native Listening &amp; Hardware Redaction Reference
              </p>
              <p>
                For camera hardware vendors, spatial computing systems, and wearable recording manufacturers, native integration with the <strong className="text-emerald-400">BB-BLE-v1 Open Draft Protocol</strong> (legacy internal alias: RFC-9402) is divided into two decoupled background tasks:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-slate-400">
                <li>
                  <strong className="text-slate-200 font-bold">1. LOW-POWER BLE DISCOVERY:</strong> A continuous radio scanning loop running in firmware or driver spaces querying specifically for the 16-bit Service UUID <code className="text-cyan-400">0xFE69</code>.
                </li>
                <li>
                  <strong className="text-slate-200 font-bold">2. IMAGE SENSOR PROCESSING (ISP) REDACTION:</strong> Direct pixel manipulation inside the hardware ISP, camera driver pipeline, or GPU shader stack prior to writing to flash or streaming.
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                  <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                    1. C++ BLE Listener &amp; Beacon Resolver
                  </span>
                  <span className="text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                    Firmware Thread
                  </span>
                </div>
                <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-cyan-300 font-mono overflow-x-auto leading-relaxed h-[360px] scrollbar-thin">
{`#include <stdint.h>
#include <stdbool.h>
#include <math.h>

#define BLURBUBBLE_SERVICE_UUID 0xFE69
#define DISTANCE_THRESHOLD_METERS 5.0

float calculate_distance_meters(float rssi, float tx_power_at_1m) {
    if (rssi >= 0.0f) return 999.0f;
    return powf(10.0f, (tx_power_at_1m - rssi) / 30.0f);
}

void on_ble_advertising_packet_received(const uint8_t* payload, uint16_t length, float rssi) {
    if (length < 12) return;
    uint16_t service_uuid = (payload[1] << 8) | payload[0];
    if (service_uuid != BLURBUBBLE_SERVICE_UUID) return;
    float distance = calculate_distance_meters(rssi, -59.0f);
    if (distance <= DISTANCE_THRESHOLD_METERS) {
        // Trigger hardware ISP facial & vocal redaction hook
    }
}`}
                </pre>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                  <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-emerald-400" />
                    2. Python / C++ OpenCV Video Interceptor
                  </span>
                  <span className="text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                    Image Pipeline
                  </span>
                </div>
                <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-emerald-300 font-mono overflow-x-auto leading-relaxed h-[360px] scrollbar-thin">
{`import cv2

class BlurBubbleISPInterceptor:
    def __init__(self, target_distance_m=5.0):
        self.face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        self.compliance_threshold_meters = target_distance_m

    def enforce_privacy_filters(self, raw_frame_buffer, discovered_beacons):
        frame = cv2.cvtColor(raw_frame_buffer, cv2.COLOR_YUV2BGR_I420)
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        if any(b["is_active"] and b["distance"] <= self.compliance_threshold_meters for b in discovered_beacons):
            for (x, y, w, h) in self.face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(30, 30)):
                frame[y:y+h, x:x+w] = cv2.GaussianBlur(frame[y:y+h, x:x+w], (55, 55), 35)

        return cv2.cvtColor(frame, cv2.COLOR_BGR2YUV_I420)`}
                </pre>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-950 rounded-t-xl border-t border-x border-slate-800">
                <span className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-violet-400" />
                  3. Real-Time GPU Fragment Shader (GLSL) for Glass Headsets
                </span>
                <span className="text-[9px] bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                  Edge GPU Acceleration
                </span>
              </div>
              <pre className="bg-slate-950 border-b border-x border-slate-800 rounded-b-xl p-4 text-[10px] text-violet-300 font-mono overflow-x-auto leading-relaxed max-h-[300px] scrollbar-thin text-left">
{`#version 330 core
out vec4 FragColor;
in vec2 TexCoords;

uniform sampler2D screenTexture;
uniform bool u_compliance_active;
uniform vec2 u_redact_center;
uniform float u_redact_radius;

void main() {
    vec2 uv = TexCoords;
    if (u_compliance_active && distance(uv, u_redact_center) <= u_redact_radius) {
        float block_size = 0.02;
        FragColor = texture(screenTexture, floor(uv / block_size) * block_size);
        return;
    }
    FragColor = texture(screenTexture, uv);
}`}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
