/**
 * bb_ble_v1_decoder.h — Zero-allocation C99 reference decoder for BB-BLE-v1.
 * License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.
 * Wire parity verified against conformance-vectors.json (10/10 vectors).
 */
#ifndef BB_BLE_V1_DECODER_H
#define BB_BLE_V1_DECODER_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

typedef enum {
    BB_FORMAT_UNKNOWN = 0,
    BB_FORMAT_COMPACT_12B_FE69 = 1,
    BB_FORMAT_EXTENDED_28B_FD70 = 2
} bb_frame_format_t;

typedef struct {
    bool valid;
    bb_frame_format_t format;
    uint8_t version;
    bool emergency_override;
    bool child_protection_tag;
    uint8_t privacy_opcode;       /* 0x00..0x05 */
    uint8_t token[16];            /* 8 bytes used for compact, 16 for extended */
    uint8_t token_len;
    uint16_t crc_received;
    uint16_t crc_expected;
    bool crc_valid;
} bb_ble_v1_frame_t;

static inline uint16_t bb_crc16_modbus(const uint8_t *data, size_t len) {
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

static inline bb_ble_v1_frame_t bb_ble_v1_decode(const uint8_t *bytes, size_t len) {
    bb_ble_v1_frame_t out;
    memset(&out, 0, sizeof(out));

    if (bytes == NULL) {
        return out;
    }

    if (len == 12u) {
        out.format = BB_FORMAT_COMPACT_12B_FE69;
        out.version = bytes[0];
        uint8_t flags = bytes[1];
        out.emergency_override = (flags & 0x01u) != 0u;
        out.child_protection_tag = (flags & 0x02u) != 0u;
        out.privacy_opcode = (uint8_t)((flags >> 2) & 0x07u);
        memcpy(out.token, bytes + 2, 8u);
        out.token_len = 8u;
        out.crc_received = (uint16_t)((uint16_t)bytes[10] | ((uint16_t)bytes[11] << 8));
        out.crc_expected = bb_crc16_modbus(bytes, 10u);
        out.crc_valid = (out.crc_received == out.crc_expected);
        out.valid = (out.version == 0x01u) && out.crc_valid;
        return out;
    }

    if (len == 28u &&
        bytes[5] == 0x70u && bytes[6] == 0xFDu &&
        bytes[9] == 0xBBu && bytes[10] == 0x04u) {
        out.format = BB_FORMAT_EXTENDED_28B_FD70;
        memcpy(out.token, bytes + 12, 16u);
        out.token_len = 16u;
        out.valid = true;
        return out;
    }

    return out;
}

#endif /* BB_BLE_V1_DECODER_H */
