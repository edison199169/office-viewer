import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome, decodeText } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'file.txt');
  const pre = document.createElement('pre');
  pre.className = 'ov-pre';
  pre.textContent = decodeText(payload.bytes ?? new ArrayBuffer(0));
  chrome.main.appendChild(pre);
  chrome.setStatus('Text');
  return { destroy: () => chrome.destroy() };
}
