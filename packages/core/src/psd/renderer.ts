import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'image.psd');
  const { readPsd } = await import('ag-psd');
  const psd = readPsd(new Uint8Array(payload.bytes ?? new ArrayBuffer(0)), { skipLayerImageData: false, skipCompositeImageData: false, skipThumbnail: false });
  const canvas = psd.canvas ?? psd.imageResources?.thumbnail;
  const wrap = document.createElement('div');
  wrap.className = 'ov-media';
  if (canvas instanceof HTMLCanvasElement) wrap.appendChild(canvas);
  else wrap.textContent = `PSD ${psd.width ?? ''}×${psd.height ?? ''}（没有合成画布）`;
  chrome.main.appendChild(wrap);
  chrome.setStatus(`${psd.width ?? '?'} × ${psd.height ?? '?'}`);
  return { destroy: () => chrome.destroy() };
}
