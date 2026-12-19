import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'Main.class');
  const pre = document.createElement('pre');
  pre.className = 'ov-pre';
  pre.textContent = decompile(payload.bytes ?? new ArrayBuffer(0));
  chrome.main.appendChild(pre);
  chrome.setStatus('Java class');
  return { destroy: () => chrome.destroy() };
}

function decompile(bytes: ArrayBuffer): string {
  const data = new Uint8Array(bytes);
  const view = new DataView(bytes);
  if (data.length < 10 || view.getUint32(0) !== 0xcafebabe) return '不是 Java class 文件（缺少 CAFEBABE）。';
  const minor = view.getUint16(4);
  const major = view.getUint16(6);
  const count = view.getUint16(8);
  const lines = [`class version ${major}.${minor}`, `constant pool count ${count}`, ''];
  let offset = 10;
  const utf8 = new Map<number, string>();
  for (let i = 1; i < count; i += 1) {
    if (offset >= data.length) break;
    const tag = data[offset];
    offset += 1;
    if (tag === 1) {
      const len = view.getUint16(offset);
      offset += 2;
      const text = new TextDecoder().decode(data.subarray(offset, offset + len));
      utf8.set(i, text);
      offset += len;
    } else if (tag === 7 || tag === 8 || tag === 16 || tag === 19 || tag === 20) offset += 2;
    else if (tag === 3 || tag === 4 || tag === 9 || tag === 10 || tag === 11 || tag === 12 || tag === 17 || tag === 18) offset += 4;
    else if (tag === 5 || tag === 6) { offset += 8; i += 1; }
    else if (tag === 15) offset += 3;
    else break;
  }
  const names = [...utf8.values()].filter((item) => item.length > 0 && item.length < 200);
  lines.push('strings:');
  for (const name of names.slice(0, 200)) lines.push(`  ${name}`);
  return lines.join('\n');
}
