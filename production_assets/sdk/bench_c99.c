/**
 * bench_c99.c — Self-contained C99 verification, spatial matching, fuzz & micro-benchmark suite.
 * Compile: gcc -std=c99 -O2 -Wall -Wextra -Werror -Iproduction_assets/sdk production_assets/sdk/bench_c99.c -lm -o /tmp/bb_bench_c99
 */
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <time.h>

#include "bb_ble_v1_decoder.h"
#include "bb_ble_v1_receiver.h"
#include "bb_ble_v1_spatial.h"

static uint32_t xorshift32(uint32_t *state) {
    uint32_t x = *state;
    x ^= x << 13;
    x ^= x >> 17;
    x ^= x << 5;
    *state = x;
    return x;
}

int main(void) {
    const uint8_t v01[12] = {0x01,0x04,0xAA,0xBB,0xCC,0xDD,0x11,0x22,0x33,0x44,0xDE,0x24};
    const uint8_t v04[12] = {0x01,0x0E,0x12,0x34,0x56,0x78,0x9A,0xBC,0xDE,0xF0,0x82,0x50};
    const uint8_t v07[12] = {0x01,0x04,0xAA,0x3B,0xCC,0xDD,0x11,0x22,0x33,0x44,0xDE,0x24};
    const uint8_t v10[28] = {
        0x02,0x01,0x06,0x03,0x03,0x70,0xFD,0x13,0xFF,0xBB,0x04,0x10,
        0x10,0x20,0x30,0x40,0x50,0x60,0x70,0x80,0x90,0xA0,0xB0,0xC0,0xD0,0xE0,0xF0,0x01
    };

    /* 1. Decoder + Receiver checks */
    bb_receiver_state_t rx;
    bb_receiver_init(&rx, BB_RECEIVER_DEFAULT_RSSI_MIN, BB_RECEIVER_DEFAULT_TTL_MS);
    assert(!bb_receiver_ingest(&rx, v01, 12, -85, 1000));
    assert(!bb_receiver_ingest(&rx, v07, 12, -55, 1000));
    assert(bb_receiver_ingest(&rx, v01, 12, -58, 1000));
    assert(bb_receiver_ingest(&rx, v04, 12, -56, 1500));
    assert(bb_receiver_ingest(&rx, v10, 28, -55, 1600));

    uint8_t opcode = 0;
    bool child = false;
    assert(bb_receiver_query_active(&rx, 2000, &opcode, &child) == 3);
    assert(opcode == 0x03 && child);
    assert(bb_receiver_query_active(&rx, 13000, &opcode, &child) == 0);

    /* 2. Spatial matcher checks */
    bb_face_box_t faces[2] = { {0.2f, 0.12f}, {0.8f, 0.12f} };
    bb_face_decision_t dec[2];
    bb_spatial_config_t cfg = bb_spatial_default_config();

    /* SPATIAL-01: Direct left match */
    bb_spatial_beacon_t b_left = { 1, false, true, -22.0f, true, 3.0f, -58 };
    bb_spatial_match_faces(faces, 2, &b_left, 1, &cfg, dec);
    assert(dec[0].should_redact && dec[0].reason == BB_MATCH_BEARING_DIRECT);
    assert(!dec[1].should_redact && dec[1].reason == BB_MATCH_NONE);

    /* SPATIAL-02: Out of FOV */
    bb_spatial_beacon_t b_out = { 2, false, true, 65.0f, true, 2.5f, -55 };
    bb_spatial_match_faces(faces, 2, &b_out, 1, &cfg, dec);
    assert(!dec[0].should_redact && !dec[1].should_redact);

    /* SPATIAL-03: Ambiguous overlapping crowd */
    bb_face_box_t crowd[2] = { {0.44f, 0.12f}, {0.56f, 0.12f} };
    bb_spatial_beacon_t b_mid = { 4, true, true, 0.0f, true, 2.0f, -54 };
    bb_spatial_match_faces(crowd, 2, &b_mid, 1, &cfg, dec);
    assert(dec[0].should_redact && dec[0].reason == BB_MATCH_BEARING_AMBIGUOUS);
    assert(dec[1].should_redact && dec[1].reason == BB_MATCH_BEARING_AMBIGUOUS);

    /* SPATIAL-04: Omnidirectional fail-closed */
    bb_spatial_beacon_t b_omni = { 3, false, false, 0.0f, false, 0.0f, -62 };
    bb_spatial_match_faces(faces, 2, &b_omni, 1, &cfg, dec);
    assert(dec[0].should_redact && dec[0].reason == BB_MATCH_OMNI_FALLBACK);
    assert(dec[1].should_redact && dec[1].reason == BB_MATCH_OMNI_FALLBACK);

    /* SPATIAL-05: UWB out of range */
    bb_spatial_beacon_t b_far = { 1, false, true, 0.0f, true, 11.5f, -64 };
    bb_spatial_match_faces(faces, 2, &b_far, 1, &cfg, dec);
    assert(!dec[0].should_redact && !dec[1].should_redact);

    /* 3. Exhaustive 96 single-bit flip check */
    size_t single_bit_escapes = 0;
    for (size_t i = 0; i < 12; ++i) {
        for (int bit = 0; bit < 8; ++bit) {
            uint8_t mut[12];
            memcpy(mut, v01, 12);
            mut[i] ^= (uint8_t)(1u << bit);
            if (bb_ble_v1_decode(mut, 12).valid) ++single_bit_escapes;
        }
    }
    assert(single_bit_escapes == 0);

    /* 4. Deterministic fuzz + micro-benchmark */
    uint32_t rng = 0xBB049402u;
    size_t fuzz_false_accepts = 0;
    for (size_t i = 0; i < 10000; ++i) {
        uint8_t buf[32];
        size_t len = (size_t)(xorshift32(&rng) % 33u);
        for (size_t j = 0; j < len; ++j) buf[j] = (uint8_t)(xorshift32(&rng) & 0xFFu);
        bb_ble_v1_frame_t f = bb_ble_v1_decode(buf, len);
        if (len == 12u && f.valid && !f.crc_valid) ++fuzz_false_accepts;
    }
    assert(fuzz_false_accepts == 0);

    const size_t iters = 200000u;
    volatile size_t ok_count = 0u;
    clock_t t0 = clock();
    for (size_t i = 0; i < iters; ++i) {
        if (bb_ble_v1_decode(v01, 12).valid) ok_count += 1u;
    }
    clock_t t1 = clock();
    double elapsed_sec = (double)(t1 - t0) / (double)CLOCKS_PER_SEC;
    double ns_per_frame = (elapsed_sec * 1e9) / (double)iters;

    printf("C99_SDK_ALL_PASS iters=%zu ok=%zu ns_per_frame=%.1f single_bit_escapes=%zu fuzz_false_accepts=%zu\n",
           iters, (size_t)ok_count, ns_per_frame, single_bit_escapes, fuzz_false_accepts);
    return 0;
}
