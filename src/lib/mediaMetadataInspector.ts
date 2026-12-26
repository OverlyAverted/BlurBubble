/**
 * Client-Side Media Metadata & C2PA/JUMBF Binary Inspector + Selective Scrubber
 *
 * Parses and selectively strips real binary containers in browser RAM (zero uploads):
 *   - JPEG: APP1 (EXIF/GPS/XMP), APP11 (JUMBF/C2PA), APP13 (IPTC), COM
 *   - PNG:  eXIf, tEXt, iTXt, zTXt, caBX (C2PA)
 *   - WebP: EXIF, XMP
 *   - MP4:  C2PA JUMBF uuid box detection + udta/meta detection
 */

import { C2PA_JUMBF_UUID } from './c2paProvenance';

export type SupportedContainerFormat = 'jpeg' | 'png' | 'webp' | 'mp4' | 'unknown';

export interface MetadataFinding {
  id: string;
  label: string;
  category: 'location' | 'device' | 'provenance' | 'text' | 'timing';
  severity: 'high' | 'medium' | 'info';
  detail: string;
  rawTag: string;
}

export interface MediaMetadataReport {
  format: SupportedContainerFormat;
  mimeType: string;
  byteLength: number;
  gpsFound: boolean;
  c2paPresent: boolean;
  exifPresent: boolean;
  xmpPresent: boolean;
  iptcPresent: boolean;
  findings: MetadataFinding[];
  removableSummary: string;
}

export interface ScrubOptions {
  stripGpsAndExif: boolean;
  stripXmpAndText: boolean;
  stripC2pa: boolean;
}

const PNG_SIG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

function ascii(bytes: Uint8Array, start: number, len: number): string {
  const end = Math.min(bytes.length, start + len);
  let out = '';
  for (let i = start; i < end; i++) out += String.fromCharCode(bytes[i]);
  return out;
}

function readU16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readU32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  ) >>> 0;
}

function readU32LE(bytes: Uint8Array, offset: number): number {
  return (
    bytes[offset] +
    (bytes[offset + 1] << 8) +
    (bytes[offset + 2] << 16) +
    ((bytes[offset + 3] << 24) >>> 0)
  ) >>> 0;
}

function writeU32LE(value: number): Uint8Array {
  return new Uint8Array([
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff,
  ]);
}

function containsAscii(bytes: Uint8Array, needle: string, start = 0, end = bytes.length): boolean {
  const limit = Math.min(bytes.length, end) - needle.length;
  for (let i = Math.max(0, start); i <= limit; i++) {
    let ok = true;
    for (let j = 0; j < needle.length; j++) {
      if (bytes[i + j] !== needle.charCodeAt(j)) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

function bytesEqualAt(bytes: Uint8Array, target: Uint8Array, offset: number): boolean {
  if (offset + target.length > bytes.length) return false;
  for (let i = 0; i < target.length; i++) {
    if (bytes[offset + i] !== target[i]) return false;
  }
  return true;
}

function concatUint8(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export function detectContainerFormat(bytes: Uint8Array): SupportedContainerFormat {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpeg';
  }
  if (bytes.length >= 8 && bytesEqualAt(bytes, PNG_SIG, 0)) {
    return 'png';
  }
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    return 'webp';
  }
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === 'ftyp') {
    return 'mp4';
  }
  return 'unknown';
}

function hasGpsIfdMarker(bytes: Uint8Array, start: number, end: number): boolean {
  // Heuristic check inside EXIF/XMP segment for GPS IFD pointer (0x8825 BE/LE) or exif:GPS tags
  if (containsAscii(bytes, 'GPSLatitude', start, end) || containsAscii(bytes, 'GPSLongitude', start, end)) {
    return true;
  }
  for (let i = start; i < Math.min(end, bytes.length - 1); i++) {
    if ((bytes[i] === 0x88 && bytes[i + 1] === 0x25) || (bytes[i] === 0x25 && bytes[i + 1] === 0x88)) {
      return true;
    }
  }
  return false;
}

export function inspectMediaMetadata(bytes: Uint8Array): MediaMetadataReport {
  const format = detectContainerFormat(bytes);
  const findings: MetadataFinding[] = [];
  let gpsFound = false;
  let c2paPresent = false;
  let exifPresent = false;
  let xmpPresent = false;
  let iptcPresent = false;

  if (format === 'jpeg') {
    let offset = 2;
    while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
      const marker = bytes[offset + 1];
      if (marker === 0xda || marker === 0xd9) break; // SOS / EOI
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
        offset += 2;
        continue;
      }
      const segLen = readU16BE(bytes, offset + 2);
      if (segLen < 2 || offset + 2 + segLen > bytes.length) break;
      const segStart = offset + 4;
      const segEnd = offset + 2 + segLen;

      if (marker === 0xe1) {
        if (containsAscii(bytes, 'Exif\0\0', segStart, segStart + 8)) {
          exifPresent = true;
          const hasGps = hasGpsIfdMarker(bytes, segStart, segEnd);
          if (hasGps) {
            gpsFound = true;
            findings.push({
              id: `jpg-gps-${offset}`,
              label: 'GPS location pointer detected',
              category: 'location',
              severity: 'high',
              detail: 'EXIF segment contains GPS tags (0x8825) that can pinpoint where this photo was taken.',
              rawTag: 'APP1/EXIF GPS',
            });
          }
          findings.push({
            id: `jpg-exif-${offset}`,
            label: 'EXIF camera & device metadata',
            category: 'device',
            severity: 'medium',
            detail: `APP1 EXIF block (${segLen} bytes) may include phone model, lens, serial hints, and capture time.`,
            rawTag: 'APP1/EXIF',
          });
        } else if (containsAscii(bytes, 'http://ns.adobe.com/xap/1.0/', segStart, segStart + 36)) {
          xmpPresent = true;
          if (hasGpsIfdMarker(bytes, segStart, segEnd)) gpsFound = true;
          findings.push({
            id: `jpg-xmp-${offset}`,
            label: 'XMP editing & software history',
            category: 'timing',
            severity: 'medium',
            detail: `Embedded XMP packet (${segLen} bytes) can reveal editing apps, timestamps, and creator names.`,
            rawTag: 'APP1/XMP',
          });
        }
      } else if (marker === 0xeb) {
        if (containsAscii(bytes, 'c2pa', segStart, segEnd) || containsAscii(bytes, 'jumb', segStart, segStart + 24)) {
          c2paPresent = true;
          findings.push({
            id: `jpg-c2pa-${offset}`,
            label: 'C2PA / Content Credentials manifest',
            category: 'provenance',
            severity: 'info',
            detail: `APP11 JUMBF provenance box (${segLen} bytes) found. Verify whether it exposes creator or device identity before stripping.`,
            rawTag: 'APP11/JUMBF',
          });
        }
      } else if (marker === 0xed) {
        iptcPresent = true;
        findings.push({
          id: `jpg-iptc-${offset}`,
          label: 'IPTC author / caption metadata',
          category: 'text',
          severity: 'medium',
          detail: `APP13 IPTC block (${segLen} bytes) can carry author credit, copyright, or location labels.`,
          rawTag: 'APP13/IPTC',
        });
      } else if (marker === 0xfe) {
        findings.push({
          id: `jpg-com-${offset}`,
          label: 'Embedded JPEG comment',
          category: 'text',
          severity: 'info',
          detail: `Comment segment (${segLen} bytes) contains hidden plain-text bytes.`,
          rawTag: 'COM',
        });
      }

      offset = segEnd;
    }
  } else if (format === 'png') {
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const length = readU32BE(bytes, offset);
      const type = ascii(bytes, offset + 4, 4);
      const dataStart = offset + 8;
      const dataEnd = dataStart + length;
      if (dataEnd + 4 > bytes.length) break;

      if (type === 'eXIf') {
        exifPresent = true;
        if (hasGpsIfdMarker(bytes, dataStart, dataEnd)) {
          gpsFound = true;
          findings.push({
            id: `png-gps-${offset}`,
            label: 'GPS location pointer detected',
            category: 'location',
            severity: 'high',
            detail: 'PNG eXIf chunk contains GPS tags (0x8825).',
            rawTag: 'eXIf GPS',
          });
        }
        findings.push({
          id: `png-exif-${offset}`,
          label: 'EXIF metadata chunk',
          category: 'device',
          severity: 'medium',
          detail: `PNG eXIf chunk (${length} bytes) may hold device model and capture timestamp.`,
          rawTag: 'eXIf',
        });
      } else if (type === 'caBX') {
        c2paPresent = true;
        findings.push({
          id: `png-c2pa-${offset}`,
          label: 'C2PA / Content Credentials chunk',
          category: 'provenance',
          severity: 'info',
          detail: `PNG caBX provenance chunk (${length} bytes) embedded.`,
          rawTag: 'caBX',
        });
      } else if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
        const preview = ascii(bytes, dataStart, Math.min(28, length)).replace(/[^\x20-\x7e]/g, ' ').trim();
        if (type === 'iTXt' && containsAscii(bytes, 'XML:com.adobe.xmp', dataStart, dataStart + 24)) {
          xmpPresent = true;
        }
        findings.push({
          id: `png-txt-${offset}`,
          label: `PNG ${type} text block`,
          category: 'text',
          severity: 'info',
          detail: preview ? `Starts with: "${preview}" (${length} bytes).` : `Hidden text metadata (${length} bytes).`,
          rawTag: type,
        });
      }

      if (type === 'IEND') break;
      offset = dataEnd + 4;
    }
  } else if (format === 'webp') {
    let offset = 12;
    while (offset + 8 <= bytes.length) {
      const fourcc = ascii(bytes, offset, 4);
      const size = readU32LE(bytes, offset + 4);
      const dataStart = offset + 8;
      const paddedSize = size + (size % 2);
      if (dataStart + paddedSize > bytes.length) break;

      if (fourcc === 'EXIF') {
        exifPresent = true;
        if (hasGpsIfdMarker(bytes, dataStart, dataStart + size)) {
          gpsFound = true;
          findings.push({
            id: `webp-gps-${offset}`,
            label: 'GPS location pointer detected',
            category: 'location',
            severity: 'high',
            detail: 'WebP EXIF chunk contains GPS tags.',
            rawTag: 'EXIF GPS',
          });
        }
        findings.push({
          id: `webp-exif-${offset}`,
          label: 'WebP EXIF metadata',
          category: 'device',
          severity: 'medium',
          detail: `EXIF chunk (${size} bytes) may include device and timestamp info.`,
          rawTag: 'EXIF',
        });
      } else if (fourcc === 'XMP ') {
        xmpPresent = true;
        findings.push({
          id: `webp-xmp-${offset}`,
          label: 'WebP XMP metadata',
          category: 'timing',
          severity: 'medium',
          detail: `XMP chunk (${size} bytes) may store editing software and creator fields.`,
          rawTag: 'XMP ',
        });
      }
      offset = dataStart + paddedSize;
    }
  } else if (format === 'mp4') {
    let offset = 0;
    while (offset + 8 <= bytes.length) {
      const size = readU32BE(bytes, offset);
      const type = ascii(bytes, offset + 4, 4);
      if (size < 8 || offset + size > bytes.length) break;
      if (type === 'uuid' && size >= 24 && bytesEqualAt(bytes, C2PA_JUMBF_UUID, offset + 8)) {
        c2paPresent = true;
        findings.push({
          id: `mp4-c2pa-${offset}`,
          label: 'MP4 C2PA JUMBF provenance box',
          category: 'provenance',
          severity: 'info',
          detail: `ISO BMFF C2PA UUID box (${size} bytes) embedded in video container.`,
          rawTag: 'uuid/JUMBF',
        });
      } else if (type === 'udta' || type === 'meta') {
        exifPresent = true;
        findings.push({
          id: `mp4-meta-${offset}`,
          label: `MP4 ${type} metadata box`,
          category: 'device',
          severity: 'medium',
          detail: `Top-level ${type} box (${size} bytes) may hold encoder tags or timestamps.`,
          rawTag: type,
        });
      }
      offset += size;
    }
    if (!c2paPresent && containsAscii(bytes, 'c2pa', 0, bytes.length)) {
      c2paPresent = true;
      findings.push({
        id: 'mp4-c2pa-nested',
        label: 'C2PA signature string found in MP4',
        category: 'provenance',
        severity: 'info',
        detail: 'Nested C2PA marker detected; re-exporting via BlurBubble video/photo tools removes container metadata.',
        rawTag: 'c2pa',
      });
    }
  }

  const mimeMap: Record<SupportedContainerFormat, string> = {
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    mp4: 'video/mp4',
    unknown: 'application/octet-stream',
  };

  return {
    format,
    mimeType: mimeMap[format],
    byteLength: bytes.length,
    gpsFound,
    c2paPresent,
    exifPresent,
    xmpPresent,
    iptcPresent,
    findings,
    removableSummary:
      findings.length === 0
        ? 'No hidden metadata or provenance containers detected.'
        : `${findings.length} metadata block${findings.length === 1 ? '' : 's'} detected in container header.`,
  };
}

/**
 * Losslessly strips selected binary metadata segments from JPEG, PNG, and WebP.
 * Returns original bytes untouched for unknown/MP4 containers (handled via re-encode).
 */
export function stripMediaMetadata(
  bytes: Uint8Array,
  options: ScrubOptions,
): { bytes: Uint8Array; removedCount: number; format: SupportedContainerFormat } {
  const format = detectContainerFormat(bytes);

  if (format === 'jpeg') {
    const kept: Uint8Array[] = [bytes.subarray(0, 2)];
    let removedCount = 0;
    let offset = 2;

    while (offset + 2 <= bytes.length && bytes[offset] === 0xff) {
      const marker = bytes[offset + 1];
      if (marker === 0xda) {
        // Start of scan — keep remaining compressed image stream intact
        kept.push(bytes.subarray(offset));
        return { bytes: concatUint8(kept), removedCount, format };
      }
      if (marker === 0xd9) {
        kept.push(bytes.subarray(offset, offset + 2));
        break;
      }
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
        kept.push(bytes.subarray(offset, offset + 2));
        offset += 2;
        continue;
      }
      if (offset + 4 > bytes.length) break;
      const segLen = readU16BE(bytes, offset + 2);
      const segEnd = offset + 2 + segLen;
      if (segLen < 2 || segEnd > bytes.length) {
        kept.push(bytes.subarray(offset));
        break;
      }

      const segStart = offset + 4;
      const isExif = marker === 0xe1 && containsAscii(bytes, 'Exif\0\0', segStart, segStart + 8);
      const isXmp =
        marker === 0xe1 && containsAscii(bytes, 'http://ns.adobe.com/xap/1.0/', segStart, segStart + 36);
      const isC2pa =
        marker === 0xeb &&
        (containsAscii(bytes, 'c2pa', segStart, segEnd) || containsAscii(bytes, 'jumb', segStart, segStart + 24));
      const isIptcOrCom = marker === 0xed || marker === 0xfe;

      const drop =
        (options.stripGpsAndExif && isExif) ||
        (options.stripXmpAndText && (isXmp || isIptcOrCom)) ||
        (options.stripC2pa && isC2pa);

      if (drop) removedCount++;
      else kept.push(bytes.subarray(offset, segEnd));

      offset = segEnd;
    }

    return { bytes: concatUint8(kept), removedCount, format };
  }

  if (format === 'png') {
    const kept: Uint8Array[] = [bytes.subarray(0, 8)];
    let removedCount = 0;
    let offset = 8;

    while (offset + 12 <= bytes.length) {
      const length = readU32BE(bytes, offset);
      const type = ascii(bytes, offset + 4, 4);
      const end = offset + 12 + length;
      if (end > bytes.length) break;

      const drop =
        (options.stripGpsAndExif && type === 'eXIf') ||
        (options.stripXmpAndText && (type === 'tEXt' || type === 'iTXt' || type === 'zTXt')) ||
        (options.stripC2pa && type === 'caBX');

      if (drop) removedCount++;
      else kept.push(bytes.subarray(offset, end));

      offset = end;
      if (type === 'IEND') break;
    }

    return { bytes: concatUint8(kept), removedCount, format };
  }

  if (format === 'webp') {
    const bodyChunks: Uint8Array[] = [bytes.subarray(8, 12)]; // 'WEBP'
    let removedCount = 0;
    let offset = 12;

    while (offset + 8 <= bytes.length) {
      const fourcc = ascii(bytes, offset, 4);
      const size = readU32LE(bytes, offset + 4);
      const paddedSize = size + (size % 2);
      const end = offset + 8 + paddedSize;
      if (end > bytes.length) break;

      const drop =
        (options.stripGpsAndExif && fourcc === 'EXIF') ||
        (options.stripXmpAndText && fourcc === 'XMP ');

      if (drop) removedCount++;
      else bodyChunks.push(bytes.subarray(offset, end));

      offset = end;
    }

    const body = concatUint8(bodyChunks);
    const header = concatUint8([new Uint8Array([0x52, 0x49, 0x46, 0x46]), writeU32LE(body.length)]);
    return { bytes: concatUint8([header, body]), removedCount, format };
  }

  return { bytes: bytes.slice(), removedCount: 0, format };
}
