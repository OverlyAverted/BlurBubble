import type { CitizenState } from '../types';

export interface SerialProvisionPayload {
  id: string;
  range: number;
  mode: string;
  broadcast: boolean;
  faceOptOut: boolean;
  rfc: number;
}

export function buildSerialProvisionCommand(
  state: Pick<
    CitizenState,
    'anonymousId' | 'rangeMeters' | 'privacyLevel' | 'isBroadcasting' | 'facialRecognitionOptOut'
  >
): string {
  const sanitizedId = (state.anonymousId || 'BB00000000000000')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 24);
  const clampedRange = Math.max(1, Math.min(100, Math.round(state.rangeMeters || 12)));

  const payload: SerialProvisionPayload = {
    id: sanitizedId || 'BB_DEFAULT',
    range: clampedRange,
    mode: state.privacyLevel || 'strict_blur',
    broadcast: Boolean(state.isBroadcasting),
    faceOptOut: Boolean(state.facialRecognitionOptOut),
    rfc: 9402,
  };

  return `BB_CFG ${JSON.stringify(payload)}\n`;
}

export const ESP32_BEACON_ARDUINO_INO = `/**
 * BlurBubble BB-BLE-v1 Privacy Opt-Out Hardware Beacon Firmware
 * Target: ESP32 / ESP32-S3 / ESP32-C3 (Arduino Core >= 2.0)
 *
 * Exposes:
 *  - BLE Service 0xFD70 (Opt-Out Policy Characteristic 0xFD71)
 *  - BLE Service 0x180F (Battery Service -> Level 0x2A19)
 *  - BLE Advertisement Service Data 0xFE69 (BB-BLE-v1 Opt-Out Header)
 *  - USB Web Serial Configurator @ 115200 baud (accepts BB_CFG JSON commands)
 */

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <Preferences.h>

#define BLURBUBBLE_SERVICE_UUID   "0000fd70-0000-1000-8000-00805f9b34fb"
#define BLURBUBBLE_POLICY_CHAR    "0000fd71-0000-1000-8000-00805f9b34fb"
#define BATTERY_SERVICE_UUID      BLEUUID((uint16_t)0x180F)
#define BATTERY_LEVEL_CHAR_UUID   BLEUUID((uint16_t)0x2A19)
#define ADV_OPTOUT_UUID           BLEUUID((uint16_t)0xFE69)

Preferences prefs;
BLECharacteristic* pPolicyChar = nullptr;
BLECharacteristic* pBatteryChar = nullptr;

String citizenId = "A8F90C12E345D8B6";
int shieldRange = 12;
String privacyMode = "strict_blur";
bool broadcastEnabled = true;
String serialRxBuffer = "";

void refreshAdvertisingPacket() {
  BLEAdvertising* pAdv = BLEDevice::getAdvertising();
  pAdv->stop();

  if (!broadcastEnabled) {
    Serial.println("BB_STATE BROADCAST_PAUSED");
    return;
  }

  BLEAdvertisementData advData;
  advData.setFlags(0x06);
  advData.setName("BlurBubble-Beacon");

  String servicePayload = String("RFC9402|") + citizenId.substring(0, 8) + "|" + privacyMode;
  advData.setServiceData(ADV_OPTOUT_UUID, servicePayload.c_str());

  pAdv->setAdvertisementData(advData);
  pAdv->addServiceUUID(BLURBUBBLE_SERVICE_UUID);
  pAdv->start();

  if (pPolicyChar) {
    String jsonState = String("{\\"rfc\\":9402,\\"id\\":\\"") + citizenId +
                       "\\",\\"mode\\":\\"" + privacyMode +
                       "\\",\\"range\\":" + String(shieldRange) + "}";
    pPolicyChar->setValue(jsonState.c_str());
  }
}

void handleSerialCommand(String line) {
  line.trim();
  if (line.startsWith("BB_CFG ")) {
    String jsonPart = line.substring(7);
    prefs.begin("blurbubble", false);
    prefs.putString("cfg", jsonPart);

    int idIdx = jsonPart.indexOf("\\"id\\":\\"");
    if (idIdx >= 0) {
      int start = idIdx + 6;
      int end = jsonPart.indexOf("\\"", start);
      if (end > start) citizenId = jsonPart.substring(start, end);
    }

    int modeIdx = jsonPart.indexOf("\\"mode\\":\\"");
    if (modeIdx >= 0) {
      int start = modeIdx + 8;
      int end = jsonPart.indexOf("\\"", start);
      if (end > start) privacyMode = jsonPart.substring(start, end);
    }

    broadcastEnabled = jsonPart.indexOf("\\"broadcast\\":false") < 0;
    prefs.putString("id", citizenId);
    prefs.putString("mode", privacyMode);
    prefs.putBool("bcast", broadcastEnabled);
    prefs.end();

    refreshAdvertisingPacket();
    Serial.println(String("BB_ACK OK ID=") + citizenId + " MODE=" + privacyMode);
  } else if (line == "BB_PING") {
    Serial.println(String("BB_PONG ID=") + citizenId + " RFC=9402");
  }
}

void setup() {
  Serial.begin(115200);
  delay(200);

  prefs.begin("blurbubble", true);
  citizenId = prefs.getString("id", citizenId);
  privacyMode = prefs.getString("mode", privacyMode);
  broadcastEnabled = prefs.getBool("bcast", true);
  prefs.end();

  BLEDevice::init("BlurBubble-Beacon");
  BLEServer* pServer = BLEDevice::createServer();

  BLEService* pOptOutService = pServer->createService(BLURBUBBLE_SERVICE_UUID);
  pPolicyChar = pOptOutService->createCharacteristic(
    BLURBUBBLE_POLICY_CHAR,
    BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  pPolicyChar->addDescriptor(new BLE2902());
  pOptOutService->start();

  BLEService* pBattService = pServer->createService(BATTERY_SERVICE_UUID);
  pBatteryChar = pBattService->createCharacteristic(
    BATTERY_LEVEL_CHAR_UUID,
    BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  uint8_t initialLevel = 100;
  pBatteryChar->setValue(&initialLevel, 1);
  pBattService->start();

  refreshAdvertisingPacket();
  Serial.println("BB_BOOT READY RFC9402");
}

void loop() {
  while (Serial.available()) {
    char c = (char)Serial.read();
    if (c == '\\n') {
      handleSerialCommand(serialRxBuffer);
      serialRxBuffer = "";
    } else if (c != '\\r') {
      serialRxBuffer += c;
    }
  }
  delay(25);
}
`;

export const PLATFORMIO_INI_CONFIG = `; PlatformIO Project Configuration File for BlurBubble BB-BLE-v1 Hardware Beacons
; Run: pio run -e esp32c3 --target upload

[platformio]
default_envs = esp32c3

[env:esp32c3]
platform = espressif32
board = esp32-c3-devkitm-1
framework = arduino
monitor_speed = 115200
build_flags =
  -D BLURBUBBLE_RFC9402_VERSION=1
  -D BLURBUBBLE_ADV_SERVICE_UUID=0xFE69
  -D BLURBUBBLE_MFG_UUID=0xFD70

[env:esp32dev]
platform = espressif32
board = esp32dev
framework = arduino
monitor_speed = 115200

[env:nrf52840_dk]
platform = nordicnrf52
board = nrf52840_dk
framework = arduino
monitor_speed = 115200
build_flags =
  -D BLURBUBBLE_TARGET_NRF52840=1
`;

