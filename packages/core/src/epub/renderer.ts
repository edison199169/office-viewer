import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome, el } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'book.epub');
  const host = el('div', { class: 'ov-stage' });
  chrome.main.appendChild(host);
  const epub = await import('epubjs');
  const book = epub.default(payload.bytes ?? new ArrayBuffer(0), { replacements: 'blobUrl' });
  const rendition = book.renderTo(host, { width: '100%', height: '100%', flow: 'paginated' });
  await rendition.display();
  let index = 0;
  const total = (book.spine as { length?: number } | undefined)?.length ?? 1;
  const report = () => {
    options.onPageChange?.({ index, total });
    chrome.setStatus(`${index + 1} / ${total}`);
  };
  rendition.on('relocated', (location: { start?: { index?: number } }) => {
    index = location.start?.index ?? index;
    report();
  });
  const prev = el('button', { type: 'button' }, '上一页');
  const next = el('button', { type: 'button' }, '下一页');
  prev.addEventListener('click', () => { void rendition.prev(); });
  next.addEventListener('click', () => { void rendition.next(); });
  chrome.toolbar.append(prev, next);
  report();
  return {
    destroy() {
      rendition.destroy();
      book.destroy();
      chrome.destroy();
    },
    getPage: () => ({ index, total }),
  };
}
