/** Convert AIFF / AIFC PCM (and common compressed sound) into a WAV blob Chrome can play. */

export function aiffToWav(bytes: ArrayBuffer): Blob {
  const view = new DataView(bytes);
  if (readFour(view, 0) !== 'FORM' || !['AIFF', 'AIFC'].includes(readFour(view, 8))) {
    throw new Error('不是 AIFF/AIFC 文件');
  }
  let channels = 1;
  let sampleRate = 44100;
  let bits = 16;
  let compression = 'NONE';
  let sound: Uint8Array | null = null;
  let offset = 12;
  while (offset + 8 <= view.byteLength) {
    const id = readFour(view, offset);
    const size = view.getUint32(offset + 4, false);
    const start = offset + 8;
    if (id === 'COMM' && start + 18 <= view.byteLength) {
      channels = view.getInt16(start, false);
      sampleRate = readExtended(view, start + 8);
      bits = view.getInt16(start + 6, false);
      if (size >= 22) compression = readFour(view, start + 18);
    } else if (id === 'SSND') {
      const dataOffset = view.getUint32(start, false);
      sound = new Uint8Array(bytes, start + 8 + dataOffset, Math.max(0, size - 8 - dataOffset));
    }
    offset = start + size + (size % 2);
  }
  if (!sound) throw new Error('AIFF 中没有 SSND');
  const kind = compression.trim().toLowerCase();
  const pcm = kind === 'fl32' || kind === 'fl64'
    ? floatTo16(sound, kind === 'fl64')
    : kind === 'ulaw'
      ? ulawTo16(sound)
      : kind === 'alaw'
        ? alawTo16(sound)
        : bits === 16
          ? swap16(sound)
          : sound;
  const wavBits = kind.startsWith('fl') || kind === 'ulaw' || kind === 'alaw' ? 16 : bits;
  const pcmCopy = pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength) as ArrayBuffer;
  return new Blob([wavHeader(pcmCopy.byteLength, channels, sampleRate, wavBits), pcmCopy], { type: 'audio/wav' });
}

function wavHeader(dataSize: number, channels: number, rate: number, bits: number): ArrayBuffer {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  writeFour(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeFour(view, 8, 'WAVE');
  writeFour(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * channels * (bits / 8), true);
  view.setUint16(32, channels * (bits / 8), true);
  view.setUint16(34, bits, true);
  writeFour(view, 36, 'data');
  view.setUint32(40, dataSize, true);
  return header;
}

function swap16(data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.byteLength - (data.byteLength % 2));
  for (let i = 0; i < out.byteLength; i += 2) {
    out[i] = data[i + 1];
    out[i + 1] = data[i];
  }
  return out;
}

function ulawTo16(data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length * 2);
  const view = new DataView(out.buffer);
  for (let i = 0; i < data.length; i += 1) {
    const value = ~data[i] & 0xff;
    const exponent = (value >> 4) & 0x07;
    const mantissa = value & 0x0f;
    let sample = (((mantissa << 3) + 0x84) << exponent) - 0x84;
    if (value & 0x80) sample = -sample;
    view.setInt16(i * 2, sample, true);
  }
  return out;
}

function alawTo16(data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length * 2);
  const view = new DataView(out.buffer);
  for (let i = 0; i < data.length; i += 1) {
    const value = data[i] ^ 0x55;
    const exponent = (value & 0x70) >> 4;
    let sample = value & 0x0f;
    sample = exponent === 0 ? (sample << 4) + 8 : ((sample << 4) + 0x108) << (exponent - 1);
    if (value & 0x80) sample = -sample;
    view.setInt16(i * 2, sample, true);
  }
  return out;
}

function floatTo16(data: Uint8Array, is64: boolean): Uint8Array {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const width = is64 ? 8 : 4;
  const samples = Math.floor(data.byteLength / width);
  const out = new Uint8Array(samples * 2);
  const target = new DataView(out.buffer);
  for (let i = 0; i < samples; i += 1) {
    const sample = Math.max(-1, Math.min(1, is64 ? view.getFloat64(i * width, false) : view.getFloat32(i * width, false)));
    target.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return out;
}

function readExtended(view: DataView, offset: number): number {
  const exponent = view.getUint16(offset, false);
  const hi = view.getUint32(offset + 2, false);
  if (exponent === 0) return 0;
  return (hi / 0x80000000) * 2 ** (exponent - 16383);
}

function readFour(view: DataView, offset: number): string {
  return String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3));
}

function writeFour(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < 4; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
}
