import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome, decodeText } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'page.html');
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-same-origin';
  frame.srcdoc = decodeText(payload.bytes ?? new ArrayBuffer(0));
  frame.style.cssText = 'width:100%;height:100%;border:0;background:#fff';
  chrome.main.appendChild(frame);
  chrome.setStatus('沙箱 HTML');
  return { destroy: () => chrome.destroy() };
}
