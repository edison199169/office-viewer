/** Ogg page walk used to explain .ogv playback limits. Browsers can still decode Vorbis/Opus audio. */

export interface OggInfo {
  hasTheora: boolean;
  hasVorbis: boolean;
  hasOpus: boolean;
}

export function inspectOgg(bytes: ArrayBuffer): OggInfo {
  const data = new Uint8Array(bytes);
  const info: OggInfo = { hasTheora: false, hasVorbis: false, hasOpus: false };
  for (let i = 0; i + 4 < data.length; i += 1) {
    if (data[i] === 0x4f && data[i + 1] === 0x67 && data[i + 2] === 0x67 && data[i + 3] === 0x53) {
      const version = data[i + 4];
      if (version !== 0) continue;
      const segments = data[i + 26] ?? 0;
      const body = i + 27 + segments;
      const head = String.fromCharCode(...data.subarray(body, body + 8));
      if (head.includes('theora')) info.hasTheora = true;
      if (head.includes('vorbis')) info.hasVorbis = true;
      if (head.startsWith('OpusHead')) info.hasOpus = true;
    }
  }
  return info;
}
