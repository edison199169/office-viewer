import { Buffer as BufferPolyfill } from 'buffer';

/**
 * ExcelJS / JSZip decide the nodebuffer path with `typeof Buffer`.
 * Bundlers drop the implicit polyfill, so the entry installs it explicitly.
 */
export function installNodeBuffer(): void {
  const scope = globalThis as typeof globalThis & { Buffer?: typeof BufferPolyfill };
  if (typeof scope.Buffer === 'undefined') {
    scope.Buffer = BufferPolyfill;
  }
}

/**
 * JSZip records `nodebuffer` support when its module is first evaluated.
 * ExcelJS's browser build always reads zip entries as `nodebuffer`, so that
 * flag has to be turned on after the Buffer polyfill exists.
 */
export async function ensureZipNodeBuffer(): Promise<void> {
  installNodeBuffer();
  try {
    const spec = 'jszip/lib/support.js';
    const mod = await import(/* @vite-ignore */ spec) as { nodebuffer?: boolean; default?: { nodebuffer?: boolean } };
    const target = mod.default && typeof mod.default === 'object' ? mod.default : mod;
    target.nodebuffer = true;
  } catch {
    // Some bundles inline JSZip and do not expose this internal module.
  }
}

export { BufferPolyfill as Buffer };
