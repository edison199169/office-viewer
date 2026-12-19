import { PPTXViewer } from 'pptxviewjs';
import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome, el } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'slides.pptx');
  chrome.setOutlineVisible(true);
  const canvas = el('canvas');
  canvas.style.cssText = 'display:block;max-width:100%;margin:12px auto;background:#111';
  chrome.main.appendChild(canvas);
  const viewer = new PPTXViewer({ canvas, enableThumbnails: true, backgroundColor: '#111111' });
  await viewer.loadFile(payload.bytes ?? new ArrayBuffer(0));
  await viewer.render(canvas);
  const total = Math.max(1, viewer.getSlideCount());

  const paintThumbs = async () => {
    chrome.outline.replaceChildren();
    for (let index = 0; index < total; index += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `幻灯片 ${index + 1}`;
      if (index === viewer.getCurrentSlideIndex()) button.classList.add('active');
      const target = index;
      button.addEventListener('click', () => {
        void viewer.goToSlide(target, canvas).then(() => {
          options.onPageChange?.({ index: target, total });
          chrome.setStatus(`幻灯片 ${target + 1} / ${total}`);
          void paintThumbs();
        });
      });
      chrome.outline.appendChild(button);
    }
  };

  const report = () => {
    const index = viewer.getCurrentSlideIndex();
    options.onPageChange?.({ index, total });
    chrome.setStatus(`幻灯片 ${index + 1} / ${total}`);
  };
  const prev = el('button', { type: 'button' }, '上一页');
  const next = el('button', { type: 'button' }, '下一页');
  prev.addEventListener('click', () => { void viewer.previousSlide(canvas).then(report); });
  next.addEventListener('click', () => { void viewer.nextSlide(canvas).then(report); });
  chrome.toolbar.append(prev, next);
  report();
  await paintThumbs();
  return {
    destroy() {
      viewer.destroy();
      chrome.destroy();
    },
    getPage: () => ({ index: viewer.getCurrentSlideIndex(), total }),
  };
}
