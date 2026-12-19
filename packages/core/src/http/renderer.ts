import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome, decodeText } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'request.http');
  const text = decodeText(payload.bytes ?? new ArrayBuffer(0));
  const pre = document.createElement('pre');
  pre.className = 'ov-pre';
  pre.textContent = text;
  chrome.main.appendChild(pre);
  const first = text.split(/\r?\n/).find((line) => line.trim() && !line.trim().startsWith('#')) ?? '';
  chrome.setStatus(first || 'HTTP');
  return { destroy: () => chrome.destroy() };
}
