import { mkdir, writeFile } from 'node:fs/promises';
import { sampleDirs } from './sample-dirs.mjs';

/** Local audio samples. Network downloads are skipped when offline; existing files are kept. */
const wav = pcmWav(44100, 1, 0.4, 440);
for (const dir of sampleDirs) {
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/sample.wav`, wav);
  await writeFile(`${dir}/sample.m3u8`, [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-TARGETDURATION:2',
    '#EXT-X-MEDIA-SEQUENCE:0',
    '#EXTINF:1.0,',
    'sample-seg0.ts',
    '#EXTINF:1.0,',
    'sample-seg1.ts',
    '#EXT-X-ENDLIST',
    '',
  ].join('\n'));
  await writeFile(`${dir}/sample-seg0.ts`, mpegTsPacket());
  await writeFile(`${dir}/sample-seg1.ts`, mpegTsPacket());
}
console.log('wrote wav + m3u8 playlist. Remote mp4/hls assets are skipped when this environment has no media cache.');

function pcmWav(rate, seconds, _unused, frequency) {
  const samples = Math.floor(rate * seconds);
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i += 1) {
    const value = Math.round(Math.sin((2 * Math.PI * frequency * i) / rate) * 0.2 * 32767);
    data.writeInt16LE(value, i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function mpegTsPacket() {
  const packet = Buffer.alloc(188, 0xff);
  packet[0] = 0x47;
  packet[1] = 0x40;
  packet[2] = 0x00;
  packet[3] = 0x10;
  return packet;
}
