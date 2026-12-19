import { extensionOf } from '../builtin_types';
import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome } from '../ui/office_chrome';

const SAMPLE = 'The quick brown fox jumps over the lazy dog. 天地玄黄，宇宙洪荒。0123456789';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const fileName = payload.fileName || 'font.ttf';
  const ext = extensionOf(fileName);
  const chrome = createOfficeChrome(options.container, fileName);
  const faceName = `ov-font-${Math.random().toString(36).slice(2)}`;
  const bytes = payload.bytes ?? new ArrayBuffer(0);
  if (ext === '.woff2') {
    const face = new FontFace(faceName, bytes);
    await face.load();
    document.fonts.add(face);
    chrome.main.appendChild(sample(faceName));
    chrome.setStatus('WOFF2 由浏览器 FontFace 解码，只显示样张');
    return { destroy() { document.fonts.delete(face); chrome.destroy(); } };
  }
  const opentype = await import('opentype.js');
  const font = opentype.default.parse(bytes);
  const face = new FontFace(faceName, bytes);
  await face.load();
  document.fonts.add(face);
  const info = document.createElement('p');
  info.style.padding = '12px';
  info.textContent = `${font.names?.fullName?.en || fileName} · ${font.glyphs?.length ?? 0} glyphs`;
  chrome.main.append(info, sample(faceName));
  chrome.setStatus('Font');
  return { destroy() { document.fonts.delete(face); chrome.destroy(); } };
}

function sample(family: string): HTMLElement {
  const node = document.createElement('div');
  node.style.cssText = `padding:12px 16px;font-family:"${family}";font-size:28px;line-height:1.6`;
  node.textContent = SAMPLE;
  return node;
}
