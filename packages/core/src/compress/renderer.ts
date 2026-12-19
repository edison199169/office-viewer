import { extensionOf } from '../builtin_types';
import type { RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome, decodeText } from '../ui/office_chrome';

interface ArchiveEntry {
  name: string;
  size: number;
  preview?: string;
}

const PREVIEW_LIMIT = 256 * 1024;

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const fileName = payload.fileName || 'archive.zip';
  const ext = extensionOf(fileName);
  const chrome = createOfficeChrome(options.container, fileName);
  const bytes = payload.bytes ?? new ArrayBuffer(0);
  const entries = ext === '.rar' || ext === '.7z'
    ? await listLibarchive(bytes)
    : ext === '.tar' || ext === '.tar.gz' || ext === '.tgz'
      ? await listTar(bytes, ext !== '.tar')
      : await listZip(bytes);
  const table = document.createElement('table');
  table.className = 'ov-grid';
  const head = document.createElement('tr');
  head.innerHTML = '<th>名称</th><th>大小</th><th>预览</th>';
  table.appendChild(head);
  for (const entry of entries) {
    const tr = document.createElement('tr');
    const name = document.createElement('td');
    name.textContent = entry.name;
    const size = document.createElement('td');
    size.textContent = String(entry.size);
    const preview = document.createElement('td');
    preview.textContent = entry.preview ?? (entry.size > PREVIEW_LIMIT ? '大文件不预览内容' : '');
    tr.append(name, size, preview);
    table.appendChild(tr);
  }
  chrome.main.appendChild(table);
  chrome.setStatus(`${entries.length} 个条目`);
  return { destroy: () => chrome.destroy() };
}

async function listZip(bytes: ArrayBuffer): Promise<ArchiveEntry[]> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(bytes);
  const entries: ArchiveEntry[] = [];
  const files = Object.values(zip.files);
  for (const file of files) {
    let preview: string | undefined;
    if (!file.dir && (file as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize !== undefined) {
      const size = (file as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;
      if (size <= PREVIEW_LIMIT && !file.dir) {
        const text = await file.async('uint8array');
        if (looksText(text)) preview = new TextDecoder().decode(text).slice(0, 500);
      }
      entries.push({ name: file.name, size, preview });
    } else {
      entries.push({ name: file.name, size: 0, preview: file.dir ? '目录' : undefined });
    }
  }
  return entries;
}

async function listTar(bytes: ArrayBuffer, gzip: boolean): Promise<ArchiveEntry[]> {
  let data = new Uint8Array(bytes);
  if (gzip && typeof DecompressionStream !== 'undefined') {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
    data = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const entries: ArchiveEntry[] = [];
  let offset = 0;
  while (offset + 512 <= data.length) {
    const header = data.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const name = readString(header.subarray(0, 100));
    const size = parseInt(readString(header.subarray(124, 136)).trim(), 8) || 0;
    const prefix = readString(header.subarray(345, 500));
    offset += 512;
    const body = data.subarray(offset, offset + size);
    let preview: string | undefined;
    if (size > 0 && size <= PREVIEW_LIMIT && looksText(body)) preview = new TextDecoder().decode(body).slice(0, 500);
    entries.push({ name: prefix ? `${prefix}/${name}` : name, size, preview });
    offset += Math.ceil(size / 512) * 512;
  }
  return entries;
}

async function listLibarchive(bytes: ArrayBuffer): Promise<ArchiveEntry[]> {
  try {
    const wasmUrl = (await import('libarchive-wasm/dist/libarchive.wasm?url')).default;
    const { ArchiveReader, libarchiveWasm } = await import('libarchive-wasm');
    const wasm = await libarchiveWasm({ locateFile: () => wasmUrl });
    const reader = new ArchiveReader(wasm, new Int8Array(bytes));
    const entries: ArchiveEntry[] = [];
    for (const entry of reader.entries()) {
      const size = entry.getSize();
      entries.push({
        name: entry.getPathname(),
        size,
        preview: size > PREVIEW_LIMIT ? '大文件不做解压预览' : undefined,
      });
    }
    reader.free();
    return entries;
  } catch (error) {
    return [{ name: error instanceof Error ? error.message : String(error), size: 0 }];
  }
}

function readString(bytes: Uint8Array): string {
  const end = bytes.indexOf(0);
  return new TextDecoder().decode(end >= 0 ? bytes.subarray(0, end) : bytes);
}

function looksText(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) return false;
  try {
    const end = bytes.byteOffset + Math.min(bytes.byteLength, 200);
    decodeText(bytes.buffer.slice(bytes.byteOffset, end) as ArrayBuffer);
    return true;
  } catch {
    return false;
  }
}
