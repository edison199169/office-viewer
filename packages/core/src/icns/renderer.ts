import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome } from '../ui/office_chrome';

const PNG_TYPES = new Set(['icp4', 'icp5', 'icp6', 'ic07', 'ic08', 'ic09', 'ic10', 'ic11', 'ic12', 'ic13', 'ic14']);

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'icon.icns');
  const icons = extractIcnsPngs(payload.bytes ?? new ArrayBuffer(0));
  const wrap = document.createElement('div');
  wrap.className = 'ov-media';
  if (icons.length === 0) {
    wrap.textContent = '没有找到可直接显示的 PNG 图标块。';
  } else {
    for (const icon of icons) {
      const img = document.createElement('img');
      const copy = icon.buffer.slice(icon.byteOffset, icon.byteOffset + icon.byteLength) as ArrayBuffer;
      img.src = URL.createObjectURL(new Blob([copy], { type: 'image/png' }));
      img.alt = 'icns';
      wrap.appendChild(img);
    }
  }
  chrome.main.appendChild(wrap);
  chrome.setStatus(`${icons.length} images`);
  return { destroy: () => chrome.destroy() };
}

function extractIcnsPngs(bytes: ArrayBuffer): Uint8Array[] {
  const data = new Uint8Array(bytes);
  const view = new DataView(bytes);
  if (data.length < 8 || String.fromCharCode(...data.subarray(0, 4)) !== 'icns') return [];
  const icons: Uint8Array[] = [];
  let offset = 8;
  while (offset + 8 <= data.length) {
    const type = String.fromCharCode(...data.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, false);
    if (size < 8 || offset + size > data.length) break;
    const body = data.subarray(offset + 8, offset + size);
    if (PNG_TYPES.has(type) && body[0] === 0x89 && body[1] === 0x50) icons.push(body);
    offset += size;
  }
  return icons.sort((a, b) => b.length - a.length).slice(0, 4);
}
