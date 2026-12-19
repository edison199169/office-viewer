import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome } from '../ui/office_chrome';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'data.parquet');
  const { parquetReadObjects } = await import('hyparquet');
  const objects = await parquetReadObjects({ file: payload.bytes ?? new ArrayBuffer(0) });
  const rows = objects.map((row) => Object.values(row as Record<string, unknown>));
  const table = document.createElement('table');
  table.className = 'ov-grid';
  const limit = rows.slice(0, 500);
  for (const row of limit) {
    const tr = document.createElement('tr');
    const cells = Array.isArray(row) ? row : [row];
    for (const cell of cells) {
      const td = document.createElement('td');
      td.textContent = cell == null ? '' : String(cell);
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  chrome.main.appendChild(table);
  chrome.setStatus(`${rows.length} 行${rows.length > limit.length ? `，显示前 ${limit.length} 行` : ''}`);
  return { destroy: () => chrome.destroy() };
}
