// bb_ble_v1.rs — no_std zero-allocation Rust reference decoder for BB-BLE-v1.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

#![no_std]

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FrameFormat {
    Compact12BFE69,
    Extended28BFD70,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct DecodedFrame {
    pub valid: bool,
    pub format: FrameFormat,
    pub version: Option<u8>,
    pub emergency_override: bool,
    pub child_protection_tag: bool,
    pub privacy_opcode: Option<u8>,
    pub token: [u8; 16],
    pub token_len: usize,
    pub crc_valid: Option<bool>,
}

pub fn crc16_modbus(bytes: &[u8]) -> u16 {
    let mut crc: u16 = 0xFFFF;
    for &b in bytes {
        crc ^= b as u16;
        for _ in 0..8 {
            if (crc & 0x0001) != 0 {
                crc = (crc >> 1) ^ 0xA001;
            } else {
                crc >>= 1;
            }
        }
    }
    crc
}

pub fn decode(bytes: &[u8]) -> Option<DecodedFrame> {
    if bytes.len() == 12 {
        let version = bytes[0];
        let flags = bytes[1];
        let rx_crc = (bytes[10] as u16) | ((bytes[11] as u16) << 8);
        let expected_crc = crc16_modbus(&bytes[..10]);
        let crc_ok = rx_crc == expected_crc;
        let mut token = [0u8; 16];
        token[..8].copy_from_slice(&bytes[2..10]);
        return Some(DecodedFrame {
            valid: version == 0x01 && crc_ok,
            format: FrameFormat::Compact12BFE69,
            version: Some(version),
            emergency_override: (flags & 0x01) != 0,
            child_protection_tag: (flags & 0x02) != 0,
            privacy_opcode: Some((flags >> 2) & 0x07),
            token,
            token_len: 8,
            crc_valid: Some(crc_ok),
        });
    }
    if bytes.len() == 28
        && bytes[5] == 0x70
        && bytes[6] == 0xFD
        && bytes[9] == 0xBB
        && bytes[10] == 0x04
    {
        let mut token = [0u8; 16];
        token.copy_from_slice(&bytes[12..28]);
        return Some(DecodedFrame {
            valid: true,
            format: FrameFormat::Extended28BFD70,
            version: None,
            emergency_override: false,
            child_protection_tag: false,
            privacy_opcode: None,
            token,
            token_len: 16,
            crc_valid: None,
        });
    }
    None
}
