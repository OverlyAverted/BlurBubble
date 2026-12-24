/**
 * bb_ble_v1_receiver.h — Zero-allocation C99 OEM Receiver State Machine for BB-BLE-v1.
 *
 * Wraps bb_ble_v1_decoder.h to provide everything a smart-glasses ISP, action camera,
 * or embedded Linux camera needs to safely honor nearby opt-out broadcasts:
 *   1. CRC-16/MODBUS & version verification (via bb_ble_v1_decode)
 *   2. RSSI proximity gate (default >= -70 dBm to block far-away denial-of-filming)
 *   3. Fixed-size ephemeral dedup/expiry table (max 32 entries, 10s TTL, zero heap)
 *   4. Strictest-active privacy opcode arbitration (never acts as a camera kill-switch)
 *
 * License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.
 */
#ifndef BB_BLE_V1_RECEIVER_H
#define BB_BLE_V1_RECEIVER_H

#include "bb_ble_v1_decoder.h"

#define BB_RECEIVER_MAX_TRACKED      32u
#define BB_RECEIVER_DEFAULT_RSSI_MIN (-70)
#define BB_RECEIVER_DEFAULT_TTL_MS   10000u

typedef struct {
    bool active;
    uint8_t token[16];
    uint8_t token_len;
    uint8_t privacy_opcode;
    bool child_protection_tag;
    bool emergency_override;
    int8_t last_rssi_dbm;
    uint64_t last_seen_ms;
} bb_receiver_entry_t;

typedef struct {
    int8_t min_rssi_dbm;
    uint32_t ttl_ms;
    bb_receiver_entry_t entries[BB_RECEIVER_MAX_TRACKED];
} bb_receiver_state_t;

static inline void bb_receiver_init(bb_receiver_state_t *state, int8_t min_rssi_dbm, uint32_t ttl_ms) {
    if (state == NULL) return;
    memset(state, 0, sizeof(*state));
    state->min_rssi_dbm = min_rssi_dbm;
    state->ttl_ms = (ttl_ms > 0u) ? ttl_ms : BB_RECEIVER_DEFAULT_TTL_MS;
}

static inline void bb_receiver_purge_expired(bb_receiver_state_t *state, uint64_t now_ms) {
    if (state == NULL) return;
    for (size_t i = 0; i < BB_RECEIVER_MAX_TRACKED; ++i) {
        if (state->entries[i].active) {
            if (now_ms >= state->entries[i].last_seen_ms &&
                (now_ms - state->entries[i].last_seen_ms) > (uint64_t)state->ttl_ms) {
                memset(&state->entries[i], 0, sizeof(state->entries[i]));
            }
        }
    }
}

static inline bool bb_receiver_tokens_equal(const bb_receiver_entry_t *e, const bb_ble_v1_frame_t *f) {
    return e->token_len == f->token_len && memcmp(e->token, f->token, f->token_len) == 0;
}

/**
 * Ingests a raw BLE advertisement payload (12B 0xFE69 service data or 28B 0xFD70 AD frame).
 * Returns true if the frame was valid, inside the RSSI proximity gate, and recorded.
 */
static inline bool bb_receiver_ingest(
    bb_receiver_state_t *state,
    const uint8_t *bytes,
    size_t len,
    int8_t rssi_dbm,
    uint64_t now_ms
) {
    if (state == NULL || bytes == NULL) return false;
    bb_receiver_purge_expired(state, now_ms);

    if (rssi_dbm < state->min_rssi_dbm) {
        return false;
    }

    bb_ble_v1_frame_t frame = bb_ble_v1_decode(bytes, len);
    if (!frame.valid) {
        return false;
    }

    /* Update existing token entry if seen within active TTL */
    size_t slot = BB_RECEIVER_MAX_TRACKED;
    size_t oldest_slot = 0u;
    uint64_t oldest_ms = UINT64_MAX;

    for (size_t i = 0; i < BB_RECEIVER_MAX_TRACKED; ++i) {
        if (state->entries[i].active && bb_receiver_tokens_equal(&state->entries[i], &frame)) {
            slot = i;
            break;
        }
        if (!state->entries[i].active && slot == BB_RECEIVER_MAX_TRACKED) {
            slot = i;
        }
        if (state->entries[i].active && state->entries[i].last_seen_ms < oldest_ms) {
            oldest_ms = state->entries[i].last_seen_ms;
            oldest_slot = i;
        }
    }

    if (slot == BB_RECEIVER_MAX_TRACKED) {
        slot = oldest_slot;
    }

    bb_receiver_entry_t *dst = &state->entries[slot];
    dst->active = true;
    memset(dst->token, 0, sizeof(dst->token));
    memcpy(dst->token, frame.token, frame.token_len);
    dst->token_len = frame.token_len;
    dst->privacy_opcode = (frame.format == BB_FORMAT_EXTENDED_28B_FD70) ? 0x01u : frame.privacy_opcode;
    dst->child_protection_tag = frame.child_protection_tag;
    dst->emergency_override = frame.emergency_override;
    dst->last_rssi_dbm = rssi_dbm;
    dst->last_seen_ms = now_ms;
    return true;
}

static inline uint8_t bb_opcode_rank(uint8_t opcode, bool child_tag) {
    /* 0x00 = explicit opt-in (do not blur), higher values = stronger protection */
    if (opcode == 0x00u && !child_tag) return 0u;
    if (child_tag && opcode == 0x00u) return 2u;
    return (uint8_t)(opcode + 1u + (child_tag ? 1u : 0u));
}

/**
 * Queries whether active nearby opt-out signals require redaction on the current camera frame.
 * Writes the strongest recommended privacy opcode (0x01..0x05) to out_opcode if non-NULL.
 * Returns count of active nearby beacons triggering redaction (0 = pass-through).
 */
static inline size_t bb_receiver_query_active(
    bb_receiver_state_t *state,
    uint64_t now_ms,
    uint8_t *out_opcode,
    bool *out_child_advisory
) {
    if (state == NULL) return 0u;
    bb_receiver_purge_expired(state, now_ms);

    size_t count = 0u;
    uint8_t best_opcode = 0x00u;
    uint8_t best_rank = 0u;
    bool any_child = false;

    for (size_t i = 0; i < BB_RECEIVER_MAX_TRACKED; ++i) {
        const bb_receiver_entry_t *e = &state->entries[i];
        if (!e->active) continue;
        uint8_t rank = bb_opcode_rank(e->privacy_opcode, e->child_protection_tag);
        if (rank == 0u) continue;
        ++count;
        if (e->child_protection_tag) any_child = true;
        if (rank > best_rank) {
            best_rank = rank;
            best_opcode = (e->privacy_opcode == 0x00u) ? 0x01u : e->privacy_opcode;
        }
    }

    if (out_opcode != NULL) *out_opcode = best_opcode;
    if (out_child_advisory != NULL) *out_child_advisory = any_child;
    return count;
}

#endif /* BB_BLE_V1_RECEIVER_H */
