import type { XsSheet } from './parser/excel_reader';
import { sheetsToXlsxBuffer } from './parser/excel_writer';

export async function sheetsToArrayBuffer(sheets: XsSheet[]): Promise<ArrayBuffer> {
  const bytes = await sheetsToXlsxBuffer(sheets);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
