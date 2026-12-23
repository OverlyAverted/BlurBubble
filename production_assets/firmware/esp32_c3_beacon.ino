/**
 * esp32_c3_beacon.ino — BlurBubble BB-BLE-v1 Pocket Tag Firmware (ESP32-C3 / ESP32)
 *
 * Broadcasts a 12-byte BB-BLE-v1 compact opt-out frame under Service UUID 0xFE69
 * using rotating 64-bit tokens and CRC-16/MODBUS (poly 0xA001, init 0xFFFF).
 * Outputs USB Serial diagnostic lines ("BB_TX_HEX=...") compatible with the
 * BlurBubble WebSerialProvisioner and HardwareReceiverBenchPanel.
 *
 * Board: ESP32C3 Dev Module (Arduino-ESP32 core >= 2.0.14)
 * License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge
 */

#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEUtils.h>
#include <BLEAdvertising.h>
#include "mbedtls/md.h"

static const uint16_t BB_SERVICE_UUID = 0xFE69;
static const uint8_t  BB_PROTOCOL_VER = 0x01;

// Default local prototype seed — override over USB Serial using:
//   SEED:<secret_string>   |  OPCODE:<0-5>  |  CHILD:<0|1>  |  TX:<0|1>
static String gSeed = "BLURBUBBLE_DEFAULT_SEED";
static uint8_t gOpcode = 0x01;        // 0x01 = strict_blur (soft bokeh default)
static bool gChildTag = false;
static bool gEmergency = false;
static uint32_t gRotationSec = 300;   // 300s citizen, 90s child tag
static unsigned long gLastRotateMs = 0;

BLEAdvertising *gAdvertising = nullptr;

static uint16_t crc16Modbus(const uint8_t *data, size_t len) {
  uint16_t crc = 0xFFFFu;
  for (size_t i = 0; i < len; ++i) {
    crc ^= (uint16_t)data[i];
    for (uint8_t bit = 0; bit < 8; ++bit) {
      if ((crc & 0x0001u) != 0u) {
        crc = (uint16_t)((crc >> 1) ^ 0xA001u);
      } else {
        crc = (uint16_t)(crc >> 1);
      }
    }
  }
  return crc;
}

static void deriveEpochToken(uint32_t epochBucket, uint8_t outToken[8]) {
  String msg = "RFC9402:" + String(gRotationSec) + ":" + String(epochBucket);
  uint8_t hmac[32];
  mbedtls_md_context_t ctx;
  mbedtls_md_init(&ctx);
  mbedtls_md_setup(&ctx, mbedtls_md_info_from_type(MBEDTLS_MD_SHA256), 1);
  mbedtls_md_hmac_starts(&ctx, (const unsigned char *)gSeed.c_str(), gSeed.length());
  mbedtls_md_hmac_update(&ctx, (const unsigned char *)msg.c_str(), msg.length());
  mbedtls_md_hmac_finish(&ctx, hmac);
  mbedtls_md_free(&ctx);
  memcpy(outToken, hmac, 8);
}

static void updateBroadcastFrame() {
  uint32_t epochBucket = (uint32_t)((millis() / 1000UL) / gRotationSec);
  uint8_t frame[12];
  frame[0] = BB_PROTOCOL_VER;
  frame[1] = (gEmergency ? 0x01 : 0x00) |
             (gChildTag ? 0x02 : 0x00) |
             ((gOpcode & 0x07) << 2);

  deriveEpochToken(epochBucket, &frame[2]);
  uint16_t crc = crc16Modbus(frame, 10);
  frame[10] = (uint8_t)(crc & 0xFF);
  frame[11] = (uint8_t)((crc >> 8) & 0xFF);

  BLEAdvertisementData advData;
  advData.setFlags(ESP_BLE_ADV_FLAG_GEN_DISC | ESP_BLE_ADV_FLAG_BREDR_NOT_SPT);
  advData.setCompleteServices(BLEUUID(BB_SERVICE_UUID));
  String svcPayload;
  for (size_t i = 0; i < sizeof(frame); ++i) {
    svcPayload += (char)frame[i];
  }
  advData.setServiceData(BLEUUID(BB_SERVICE_UUID), svcPayload);

  gAdvertising->stop();
  gAdvertising->setAdvertisementData(advData);
  gAdvertising->start();

  // Emit exact spaced hex line for WebSerial / Receiver Bench verification
  Serial.print("BB_TX_HEX=");
  for (size_t i = 0; i < sizeof(frame); ++i) {
    if (i > 0) Serial.print(' ');
    if (frame[i] < 0x10) Serial.print('0');
    Serial.print(frame[i], HEX);
  }
  Serial.println();
}

static void handleSerialLine(const String &line) {
  String cmd = line;
  cmd.trim();
  if (cmd.startsWith("SEED:")) {
    gSeed = cmd.substring(5);
    Serial.println("OK:SEED_UPDATED");
    updateBroadcastFrame();
  } else if (cmd.startsWith("OPCODE:")) {
    int op = cmd.substring(7).toInt();
    if (op >= 0 && op <= 5) {
      gOpcode = (uint8_t)op;
      Serial.println("OK:OPCODE_UPDATED");
      updateBroadcastFrame();
    }
  } else if (cmd.startsWith("CHILD:")) {
    gChildTag = cmd.substring(6).toInt() != 0;
    gRotationSec = gChildTag ? 90 : 300;
    Serial.println("OK:CHILD_MODE_UPDATED");
    updateBroadcastFrame();
  } else if (cmd.startsWith("EMERG:")) {
    gEmergency = cmd.substring(6).toInt() != 0;
    Serial.println("OK:EMERGENCY_UPDATED");
    updateBroadcastFrame();
  } else if (cmd == "PING" || cmd == "TX_DUMP") {
    updateBroadcastFrame();
  } else if (cmd.length() > 0) {
    Serial.println("ERR:UNKNOWN_CMD");
  }
}

void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("BLURBUBBLE_BB_BLE_V1_READY");

  BLEDevice::init("BB-Tag");
  BLEDevice::setPower(ESP_PWR_LVL_N0); // 0 dBm balanced street range
  gAdvertising = BLEDevice::getAdvertising();
  gAdvertising->setScanResponse(false);
  gAdvertising->setMinInterval(0x0500); // ~800ms low-power advertising
  gAdvertising->setMaxInterval(0x0580); // ~880ms
  updateBroadcastFrame();
  gLastRotateMs = millis();
}

void loop() {
  if (Serial.available()) {
    handleSerialLine(Serial.readStringUntil('\n'));
  }
  if (millis() - gLastRotateMs >= (gRotationSec * 1000UL)) {
    gLastRotateMs = millis();
    updateBroadcastFrame();
  }
  delay(50);
}
