import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome, decodeText } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'image.svg');
  const text = decodeText(payload.bytes ?? new ArrayBuffer(0));
  const frame = document.createElement('iframe');
  frame.sandbox = '';
  frame.srcdoc = text;
  frame.style.cssText = 'width:100%;height:100%;border:0;background:#fff';
  chrome.main.appendChild(frame);
  chrome.setStatus('SVG');
  return { destroy: () => chrome.destroy() };
}
