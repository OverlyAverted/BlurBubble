/**
 * bb_ble_v1_spatial.h — Zero-allocation C99 Spatial Face-to-Beacon Matcher for BB-BLE-v1.
 *
 * Bridges the gap between BLE advertisements (which tell a camera *someone* nearby opted out)
 * and visual face bounding boxes (which tell a camera *where* people appear in frame).
 *
 * Inputs:
 *   - Camera horizontal field-of-view (HFOV) in degrees (e.g., 78.0f for smart glasses)
 *   - Detected face bounding boxes normalized to [0..1] horizontal image space
 *   - Active nearby BB-BLE-v1 beacons with optional AoA azimuth / UWB bearing & range
 *
 * Safety policy (fail-closed):
 *   - If a valid beacon has NO bearing info (omnidirectional BLE RSSI-only), mark all faces
 *     in frame for redaction rather than silently dropping privacy protection.
 *   - If a beacon HAS a bearing inside camera HFOV and matches multiple overlapping faces,
 *     mark every face inside the angular tolerance cone (ambiguity fallback).
 *   - If a beacon's bearing falls cleanly outside camera HFOV + tolerance, do not blur
 *     unrelated faces on screen.
 *
 * License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.
 */
#ifndef BB_BLE_V1_SPATIAL_H
#define BB_BLE_V1_SPATIAL_H

#include <math.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define BB_SPATIAL_DEFAULT_TOLERANCE_DEG  12.0f
#define BB_SPATIAL_DEFAULT_MAX_RANGE_M    8.0f

typedef struct {
    float x_center_norm;   /* [0.0 = left edge, 1.0 = right edge] */
    float width_norm;      /* normalized box width [0.0..1.0] */
} bb_face_box_t;

typedef struct {
    uint8_t privacy_opcode;      /* 0x01..0x05; 0x00 = opt-in (ignored) */
    bool child_protection_tag;
    bool has_bearing;            /* true if AoA / UWB / BLE Channel Sounding angle available */
    float bearing_deg;           /* 0 = dead ahead, negative = left, positive = right */
    bool has_distance;           /* true if UWB / ranging estimate available */
    float distance_m;            /* estimated range in meters */
    int8_t rssi_dbm;
} bb_spatial_beacon_t;

typedef struct {
    float camera_hfov_deg;       /* typically 60..110 deg */
    float angle_tolerance_deg;   /* default 12.0 deg */
    float max_range_m;           /* default 8.0 m */
    int8_t min_rssi_dbm;         /* default -70 dBm */
} bb_spatial_config_t;

typedef enum {
    BB_MATCH_NONE = 0,
    BB_MATCH_BEARING_DIRECT = 1,
    BB_MATCH_BEARING_AMBIGUOUS = 2,
    BB_MATCH_OMNI_FALLBACK = 3
} bb_match_reason_t;

typedef struct {
    bool should_redact;
    uint8_t privacy_opcode;
    bool child_protection_tag;
    bb_match_reason_t reason;
    float angular_error_deg;     /* 0..180 when matched by bearing, -1 otherwise */
} bb_face_decision_t;

static inline bb_spatial_config_t bb_spatial_default_config(void) {
    bb_spatial_config_t cfg;
    cfg.camera_hfov_deg = 78.0f;
    cfg.angle_tolerance_deg = BB_SPATIAL_DEFAULT_TOLERANCE_DEG;
    cfg.max_range_m = BB_SPATIAL_DEFAULT_MAX_RANGE_M;
    cfg.min_rssi_dbm = -70;
    return cfg;
}

static inline uint8_t bb_spatial_rank(uint8_t opcode, bool child_tag) {
    if (opcode == 0x00u && !child_tag) return 0u;
    if (child_tag && opcode == 0x00u) return 2u;
    return (uint8_t)(opcode + 1u + (child_tag ? 1u : 0u));
}

/**
 * Projects a normalized horizontal coordinate [0..1] into camera bearing degrees.
 */
static inline float bb_spatial_x_to_bearing(float x_norm, float hfov_deg) {
    float clamped = x_norm;
    if (clamped < 0.0f) clamped = 0.0f;
    if (clamped > 1.0f) clamped = 1.0f;
    return (clamped - 0.5f) * hfov_deg;
}

/**
 * Computes redaction decisions for each detected face without heap allocation.
 * out_decisions must hold at least face_count entries.
 */
static inline void bb_spatial_match_faces(
    const bb_face_box_t *faces,
    size_t face_count,
    const bb_spatial_beacon_t *beacons,
    size_t beacon_count,
    const bb_spatial_config_t *config,
    bb_face_decision_t *out_decisions
) {
    if (faces == NULL || out_decisions == NULL || face_count == 0u) return;

    bb_spatial_config_t cfg = (config != NULL) ? *config : bb_spatial_default_config();
    if (cfg.camera_hfov_deg <= 1.0f) cfg.camera_hfov_deg = 78.0f;
    if (cfg.angle_tolerance_deg < 0.0f) cfg.angle_tolerance_deg = BB_SPATIAL_DEFAULT_TOLERANCE_DEG;
    if (cfg.max_range_m <= 0.0f) cfg.max_range_m = BB_SPATIAL_DEFAULT_MAX_RANGE_M;

    for (size_t i = 0; i < face_count; ++i) {
        out_decisions[i].should_redact = false;
        out_decisions[i].privacy_opcode = 0x00u;
        out_decisions[i].child_protection_tag = false;
        out_decisions[i].reason = BB_MATCH_NONE;
        out_decisions[i].angular_error_deg = -1.0f;
    }

    if (beacons == NULL || beacon_count == 0u) return;

    float half_fov = cfg.camera_hfov_deg * 0.5f;

    for (size_t b = 0; b < beacon_count; ++b) {
        const bb_spatial_beacon_t *beacon = &beacons[b];
        uint8_t rank = bb_spatial_rank(beacon->privacy_opcode, beacon->child_protection_tag);
        if (rank == 0u) continue;
        if (beacon->rssi_dbm < cfg.min_rssi_dbm) continue;
        if (beacon->has_distance && beacon->distance_m > cfg.max_range_m) continue;

        uint8_t effective_op = (beacon->privacy_opcode == 0x00u) ? 0x01u : beacon->privacy_opcode;

        if (!beacon->has_bearing) {
            /* Fail-closed omnidirectional fallback when no AoA/UWB bearing exists */
            for (size_t i = 0; i < face_count; ++i) {
                uint8_t cur_rank = bb_spatial_rank(
                    out_decisions[i].privacy_opcode,
                    out_decisions[i].child_protection_tag
                );
                if (!out_decisions[i].should_redact || rank > cur_rank) {
                    out_decisions[i].should_redact = true;
                    out_decisions[i].privacy_opcode = effective_op;
                    out_decisions[i].child_protection_tag = beacon->child_protection_tag || out_decisions[i].child_protection_tag;
                    if (out_decisions[i].reason == BB_MATCH_NONE) {
                        out_decisions[i].reason = BB_MATCH_OMNI_FALLBACK;
                    }
                }
            }
            continue;
        }

        /* Skip beacons strictly outside horizontal camera view + tolerance */
        if (fabsf(beacon->bearing_deg) > (half_fov + cfg.angle_tolerance_deg)) {
            continue;
        }

        /* Count how many faces fall inside this beacon's bearing cone */
        size_t hits = 0u;
        for (size_t i = 0; i < face_count; ++i) {
            float face_bearing = bb_spatial_x_to_bearing(faces[i].x_center_norm, cfg.camera_hfov_deg);
            float face_half_deg = (faces[i].width_norm * 0.5f) * cfg.camera_hfov_deg;
            float err = fabsf(face_bearing - beacon->bearing_deg);
            if (err <= (cfg.angle_tolerance_deg + face_half_deg)) {
                ++hits;
            }
        }

        if (hits == 0u) continue;

        bb_match_reason_t reason = (hits == 1u) ? BB_MATCH_BEARING_DIRECT : BB_MATCH_BEARING_AMBIGUOUS;

        for (size_t i = 0; i < face_count; ++i) {
            float face_bearing = bb_spatial_x_to_bearing(faces[i].x_center_norm, cfg.camera_hfov_deg);
            float face_half_deg = (faces[i].width_norm * 0.5f) * cfg.camera_hfov_deg;
            float err = fabsf(face_bearing - beacon->bearing_deg);
            if (err <= (cfg.angle_tolerance_deg + face_half_deg)) {
                uint8_t cur_rank = bb_spatial_rank(
                    out_decisions[i].privacy_opcode,
                    out_decisions[i].child_protection_tag
                );
                if (!out_decisions[i].should_redact || rank > cur_rank) {
                    out_decisions[i].should_redact = true;
                    out_decisions[i].privacy_opcode = effective_op;
                    out_decisions[i].child_protection_tag = beacon->child_protection_tag || out_decisions[i].child_protection_tag;
                    out_decisions[i].reason = reason;
                    out_decisions[i].angular_error_deg = err;
                }
            }
        }
    }
}

#endif /* BB_BLE_V1_SPATIAL_H */
