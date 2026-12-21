/**
 * Pure TypeScript Zero-Dependency ZIP Archiver (STORE mode + CRC-32).
 * PNG/JPEG/WebP exports are already compressed, so STORE-mode ZIP runs
 * in milliseconds with zero extra bundle weight and 100% offline safety.
 */

export interface ZipFileEntry {
  name: string;
  data: Uint8Array;
  modifiedAt?: Date;
}

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function encodeDosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, Math.min(2107, date.getFullYear()));
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);
  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

function sanitizeEntryName(rawName: string, fallbackIndex: number): string {
  const stripped = rawName
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    ?.replace(/[^\w.\- ()]/g, '_')
    .trim();
  if (!stripped || stripped === '.' || stripped === '..') {
    return `redacted-${String(fallbackIndex + 1).padStart(2, '0')}.png`;
  }
  return stripped.slice(0, 120);
}

function deduplicateEntryNames(entries: ZipFileEntry[]): ZipFileEntry[] {
  const seen = new Map<string, number>();
  return entries.map((entry, idx) => {
    const clean = sanitizeEntryName(entry.name, idx);
    const key = clean.toLowerCase();
    const count = seen.get(key) ?? 0;
    seen.set(key, count + 1);
    if (count === 0) {
      return { ...entry, name: clean };
    }
    const dot = clean.lastIndexOf('.');
    const uniqueName =
      dot > 0
        ? `${clean.slice(0, dot)}-${count + 1}${clean.slice(dot)}`
        : `${clean}-${count + 1}`;
    return { ...entry, name: uniqueName };
  });
}

/**
 * Builds a valid PKZIP STORE-mode archive from in-memory binary entries.
 */
export function buildZipArchive(rawEntries: ZipFileEntry[]): Uint8Array {
  const entries = deduplicateEntryNames(rawEntries);
  const encoder = new TextEncoder();

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = computeCrc32(entry.data);
    const size = entry.data.byteLength;
    const { dosTime, dosDate } = encodeDosDateTime(entry.modifiedAt ?? new Date());

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.byteLength);
    const lhv = new DataView(localHeader.buffer);
    lhv.setUint32(0, 0x04034b50, true); // Local file header signature
    lhv.setUint16(4, 20, true); // Version needed (2.0)
    lhv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lhv.setUint16(8, 0, true); // Method: STORE (0)
    lhv.setUint16(10, dosTime, true);
    lhv.setUint16(12, dosDate, true);
    lhv.setUint32(14, crc, true);
    lhv.setUint32(18, size, true);
    lhv.setUint32(22, size, true);
    lhv.setUint16(26, nameBytes.byteLength, true);
    lhv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, entry.data);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.byteLength);
    const chv = new DataView(centralHeader.buffer);
    chv.setUint32(0, 0x02014b50, true); // Central directory signature
    chv.setUint16(4, 20, true); // Version made by
    chv.setUint16(6, 20, true); // Version needed
    chv.setUint16(8, 0x0800, true); // UTF-8 filename flag
    chv.setUint16(10, 0, true); // Method: STORE
    chv.setUint16(12, dosTime, true);
    chv.setUint16(14, dosDate, true);
    chv.setUint32(16, crc, true);
    chv.setUint32(20, size, true);
    chv.setUint32(24, size, true);
    chv.setUint16(28, nameBytes.byteLength, true);
    chv.setUint16(30, 0, true); // Extra field length
    chv.setUint16(32, 0, true); // File comment length
    chv.setUint16(34, 0, true); // Disk number start
    chv.setUint16(36, 0, true); // Internal file attributes
    chv.setUint32(38, 0, true); // External file attributes
    chv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.byteLength + size;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.byteLength;

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdv = new DataView(eocd.buffer);
  eocdv.setUint32(0, 0x06054b50, true);
  eocdv.setUint16(4, 0, true);
  eocdv.setUint16(6, 0, true);
  eocdv.setUint16(8, entries.length, true);
  eocdv.setUint16(10, entries.length, true);
  eocdv.setUint32(12, centralSize, true);
  eocdv.setUint32(16, offset, true);
  eocdv.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.byteLength;
  const output = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.byteLength;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.byteLength;
  }
  output.set(eocd, cursor);
  return output;
}

export function buildZipBlob(entries: ZipFileEntry[]): Blob {
  const bytes = buildZipArchive(entries);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'application/zip' });
}

/**
 * Lightweight ZIP parser for unit tests and offline archive verification.
 * Reads STORE-mode entries and validates CRC-32 integrity.
 */
export function inspectZipArchive(bytes: Uint8Array): Array<{ name: string; size: number; crcOk: boolean; data: Uint8Array }> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const results: Array<{ name: string; size: number; crcOk: boolean; data: Uint8Array }> = [];
  let offset = 0;

  while (offset + 30 <= bytes.byteLength) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;
    const expectedCrc = view.getUint32(offset + 14, true);
    const size = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const dataEnd = dataStart + size;
    if (dataEnd > bytes.byteLength) break;

    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
    const data = bytes.slice(dataStart, dataEnd);
    const actualCrc = computeCrc32(data);
    results.push({ name, size, crcOk: actualCrc === expectedCrc, data });
    offset = dataEnd;
  }

  return results;
}
