import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PdfTypeOptions, RendererHandle, RendererOptions, RenderPayload } from '../types';
import { typeOptionsFor } from '../type_options';
import { createOfficeChrome, el } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = options.pdfWorkerSrc || workerUrl;
  const prefs = typeOptionsFor<PdfTypeOptions>('pdf', options.typeOptions);
  const chrome = createOfficeChrome(options.container, payload.fileName || 'document.pdf');
  const showThumbs = prefs.showThumbnails !== false;
  chrome.setOutlineVisible(showThumbs);
  const doc = await pdfjs.getDocument({ data: payload.bytes }).promise;
  let pageNumber = 1;
  let scale = prefs.scale ?? options.zoom ?? 1.25;
  let rotation = 0;
  const pageLabel = el('span', {}, '');
  const canvas = el('canvas');
  const textLayer = el('div');
  textLayer.style.cssText = 'position:absolute;inset:0;line-height:1;pointer-events:auto;';
  const stage = el('div');
  stage.style.cssText = 'position:relative;margin:12px auto;width:fit-content;';
  stage.append(canvas, textLayer);
  chrome.main.appendChild(stage);

  const renderPage = async () => {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale, rotation });
    const context = canvas.getContext('2d');
    if (!context) return;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    textLayer.style.width = `${viewport.width}px`;
    textLayer.style.height = `${viewport.height}px`;
    textLayer.replaceChildren();
    await page.render({ canvasContext: context, viewport }).promise;
    const text = await page.getTextContent();
    for (const item of text.items) {
      if (!('str' in item) || !item.str) continue;
      const tx = pdfjs.Util.transform(viewport.transform, item.transform);
      const span = document.createElement('span');
      span.textContent = item.str;
      span.style.cssText = `position:absolute;left:${tx[4]}px;top:${tx[5] - item.height}px;font-size:${Math.hypot(tx[2], tx[3])}px;white-space:pre;color:transparent;`;
      textLayer.appendChild(span);
    }
    pageLabel.textContent = `${pageNumber} / ${doc.numPages}`;
    options.onPageChange?.({ index: pageNumber - 1, total: doc.numPages });
    chrome.setStatus(`第 ${pageNumber} 页，共 ${doc.numPages} 页`);
    if (showThumbs) void renderThumbs();
  };

  const renderThumbs = async () => {
    chrome.outline.replaceChildren();
    for (let n = 1; n <= doc.numPages; n += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `第 ${n} 页`;
      if (n === pageNumber) button.classList.add('active');
      const target = n;
      button.addEventListener('click', () => {
        pageNumber = target;
        void renderPage();
      });
      chrome.outline.appendChild(button);
    }
  };

  const addButton = (label: string, run: () => void) => {
    const button = el('button', { type: 'button' }, label);
    button.addEventListener('click', run);
    chrome.toolbar.appendChild(button);
  };
  addButton('上一页', () => { pageNumber = Math.max(1, pageNumber - 1); void renderPage(); });
  chrome.toolbar.appendChild(pageLabel);
  addButton('下一页', () => { pageNumber = Math.min(doc.numPages, pageNumber + 1); void renderPage(); });
  addButton('首页', () => { pageNumber = 1; void renderPage(); });
  addButton('末页', () => { pageNumber = doc.numPages; void renderPage(); });
  addButton('放大', () => { scale = Math.min(4, scale + 0.25); void renderPage(); });
  addButton('缩小', () => { scale = Math.max(0.5, scale - 0.25); void renderPage(); });
  addButton('旋转', () => { rotation = (rotation + 90) % 360; void renderPage(); });
  addButton('打印', () => { window.print(); });

  await renderPage();
  return {
    destroy() {
      void doc.destroy();
      chrome.destroy();
    },
    getPage: () => ({ index: pageNumber - 1, total: doc.numPages }),
  };
}
