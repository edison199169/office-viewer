/**
 * Minimal OLE Compound File + Word FIB reader.
 * Legacy .doc has no browser layout engine here; this extracts body text.
 */

const OLE_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

export function extractDocText(bytes: ArrayBuffer): string {
  const data = new Uint8Array(bytes);
  if (!OLE_MAGIC.every((byte, index) => data[index] === byte)) {
    return '';
  }
  const view = new DataView(bytes);
  const sectorShift = view.getUint16(0x1e, true);
  const sectorSize = 2 ** sectorShift;
  const miniSectorShift = view.getUint16(0x20, true);
  const miniSectorSize = 2 ** miniSectorShift;
  const dirStart = view.getUint32(0x30, true);
  const miniCutoff = view.getUint32(0x38, true);
  const miniFatStart = view.getUint32(0x3c, true);
  const fatSectors = readChain(view, 0x4c, sectorSize);
  const fat = buildFat(data, fatSectors, sectorSize);
  const dir = readStream(data, fat, dirStart, sectorSize, 0);
  const entries = parseDirectory(dir);
  const root = entries[0];
  const miniFat = buildFat(readStream(data, fat, miniFatStart, sectorSize, 0), [], miniSectorSize, true);
  const word = entries.find((entry) => entry.name === 'WordDocument');
  if (!word) return fallbackUtf16(data);
  const stream = readEntryStream(data, fat, miniFat, root, word, sectorSize, miniSectorSize, miniCutoff);
  return extractFibText(stream) || fallbackUtf16(stream);
}

interface DirEntry {
  name: string;
  type: number;
  start: number;
  size: number;
}

function readChain(view: DataView, offset: number, sectorSize: number): number[] {
  const count = view.getUint32(0x2c, true);
  const ids: number[] = [];
  for (let i = 0; i < count; i += 1) {
    ids.push(view.getUint32(offset + i * 4, true));
  }
  return ids;
}

function buildFat(data: Uint8Array, sectors: number[], sectorSize: number, alreadyFat = false): number[] {
  if (alreadyFat) {
    const fat: number[] = [];
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    for (let i = 0; i + 4 <= data.length; i += 4) fat.push(view.getInt32(i, true));
    return fat;
  }
  const fat: number[] = [];
  for (const sector of sectors) {
    const start = (sector + 1) * sectorSize;
    const view = new DataView(data.buffer, data.byteOffset + start, sectorSize);
    for (let i = 0; i < sectorSize; i += 4) fat.push(view.getInt32(i, true));
  }
  return fat;
}

function readStream(data: Uint8Array, fat: number[], start: number, sectorSize: number, size: number): Uint8Array {
  const chunks: Uint8Array[] = [];
  let sector = start;
  let guard = 0;
  while (sector >= 0 && sector < fat.length && guard < 100000) {
    const offset = (sector + 1) * sectorSize;
    chunks.push(data.subarray(offset, offset + sectorSize));
    sector = fat[sector] ?? -2;
    guard += 1;
    if (sector === -2 || sector === -1) break;
  }
  const merged = concat(chunks);
  return size > 0 ? merged.subarray(0, size) : merged;
}

function readEntryStream(
  data: Uint8Array,
  fat: number[],
  miniFat: number[],
  root: DirEntry | undefined,
  entry: DirEntry,
  sectorSize: number,
  miniSectorSize: number,
  miniCutoff: number,
): Uint8Array {
  if (entry.size < miniCutoff && root) {
    const mini = readStream(data, fat, root.start, sectorSize, 0);
    return readMini(mini, miniFat, entry.start, miniSectorSize, entry.size);
  }
  return readStream(data, fat, entry.start, sectorSize, entry.size);
}

function readMini(mini: Uint8Array, miniFat: number[], start: number, miniSectorSize: number, size: number): Uint8Array {
  const chunks: Uint8Array[] = [];
  let sector = start;
  let guard = 0;
  while (sector >= 0 && guard < 100000) {
    const offset = sector * miniSectorSize;
    chunks.push(mini.subarray(offset, offset + miniSectorSize));
    sector = miniFat[sector] ?? -2;
    guard += 1;
    if (sector < 0) break;
  }
  return concat(chunks).subarray(0, size);
}

function parseDirectory(dir: Uint8Array): DirEntry[] {
  const entries: DirEntry[] = [];
  const view = new DataView(dir.buffer, dir.byteOffset, dir.byteLength);
  for (let offset = 0; offset + 128 <= dir.length; offset += 128) {
    const nameLen = view.getUint16(offset + 64, true);
    const chars: string[] = [];
    const count = Math.max(0, Math.min(32, (nameLen / 2) - 1));
    for (let i = 0; i < count; i += 1) chars.push(String.fromCharCode(view.getUint16(offset + i * 2, true)));
    entries.push({
      name: chars.join(''),
      type: view.getUint8(offset + 66),
      start: view.getUint32(offset + 116, true),
      size: view.getUint32(offset + 120, true),
    });
  }
  return entries.filter((entry) => entry.type === 1 || entry.type === 2 || entry.type === 5);
}

function extractFibText(stream: Uint8Array): string {
  if (stream.length < 0x400) return '';
  const view = new DataView(stream.buffer, stream.byteOffset, stream.byteLength);
  const flags = view.getUint16(0x0a, true);
  const complex = (flags & 0x0004) !== 0;
  if (!complex) {
    const ccpText = view.getInt32(0x4c, true);
    if (ccpText > 0 && ccpText < 5_000_000) {
      return decodeUtf16(stream.subarray(0x200, 0x200 + ccpText * 2));
    }
  }
  return '';
}

function fallbackUtf16(data: Uint8Array): string {
  const text = decodeUtf16(data);
  const pieces = text.split(/\u0000+/).map((part) => part.trim()).filter((part) => part.length > 20);
  return pieces.sort((a, b) => b.length - a.length)[0] ?? '';
}

function decodeUtf16(data: Uint8Array): string {
  const even = data.length - (data.length % 2);
  const chars: string[] = [];
  for (let i = 0; i < even; i += 2) {
    const code = data[i] | (data[i + 1] << 8);
    if (code === 0) continue;
    if (code === 0x0d) chars.push('\n');
    else if (code === 0x07 || code === 0x0b) chars.push('\n');
    else if (code >= 0x20 || code === 0x09 || code === 0x0a) chars.push(String.fromCharCode(code));
  }
  return chars.join('');
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const size = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}
