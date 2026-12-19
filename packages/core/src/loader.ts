import { extensionOf, fileStem, lookupExtension } from './builtin_types';
import { matchPlugin } from './plugins';
import type { PreviewSource, PreviewTypeLike, ViewerPlugin } from './types';

export function detectType(fileName: string, plugins?: ViewerPlugin[]): PreviewTypeLike {
  const plugin = matchPlugin(fileName, plugins);
  if (plugin) return plugin.type;
  return lookupExtension(fileName)?.type ?? 'unknown';
}

export async function toArrayBuffer(source: PreviewSource): Promise<ArrayBuffer> {
  if (typeof source === 'string') {
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${source} (${response.status})`);
    }
    return response.arrayBuffer();
  }
  if (source instanceof ArrayBuffer) return source;
  if (ArrayBuffer.isView(source)) {
    return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength) as ArrayBuffer;
  }
  if (typeof Blob !== 'undefined' && source instanceof Blob) {
    return source.arrayBuffer();
  }
  throw new Error('Unsupported document source');
}

export interface PreparedSource {
  bytes: ArrayBuffer;
  sourceUrl?: string;
  fileName: string;
}

/** Keep the original URL for formats whose relatives cannot be resolved from bytes (HLS). */
export async function prepareSource(
  source: PreviewSource,
  fileName: string | undefined,
  type: PreviewTypeLike,
): Promise<PreparedSource> {
  const name = fileName || (typeof source === 'string' ? fileStem(source) : 'document');
  if (typeof source === 'string') {
    const ext = extensionOf(name || source);
    if (type === 'video' && (ext === '.m3u8' || /\.m3u8(\?|$)/i.test(source))) {
      return { bytes: new ArrayBuffer(0), sourceUrl: source, fileName: name || 'playlist.m3u8' };
    }
    return { bytes: await toArrayBuffer(source), sourceUrl: source, fileName: name };
  }
  return { bytes: await toArrayBuffer(source), fileName: name };
}
