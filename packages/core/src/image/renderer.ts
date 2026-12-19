import type { ImageTypeOptions, RendererHandle, RendererOptions, RenderPayload } from '../types';
import { typeOptionsFor } from '../type_options';
import { createOfficeChrome } from '../ui/office_chrome';
import { extensionOf } from '../builtin_types';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const chrome = createOfficeChrome(options.container, payload.fileName || 'image');
  const prefs = typeOptionsFor<ImageTypeOptions>('image', options.typeOptions);
  const ext = extensionOf(payload.fileName || '');
  const url = await imageUrl(payload.bytes ?? new ArrayBuffer(0), ext);
  const img = document.createElement('img');
  img.alt = payload.fileName || 'image';
  img.src = url;
  img.style.maxWidth = '100%';
  img.style.maxHeight = '100%';
  img.style.objectFit = prefs.fit === 'cover' ? 'cover' : prefs.fit === 'actual' ? 'none' : 'contain';
  const wrap = document.createElement('div');
  wrap.className = 'ov-media';
  wrap.appendChild(img);
  chrome.main.appendChild(wrap);
  chrome.setStatus(ext || 'image');
  return {
    destroy() {
      URL.revokeObjectURL(url);
      chrome.destroy();
    },
  };
}

interface HeifImage {
  get_width(): number;
  get_height(): number;
  display(data: ImageData, callback: (display: ImageData | null) => void): void;
}

async function imageUrl(bytes: ArrayBuffer, ext: string): Promise<string> {
  if (ext === '.heic' || ext === '.heif') {
    const libheif = (await import('libheif-js/wasm-bundle')).default as {
      HeifDecoder: new () => { decode(data: Uint8Array): HeifImage[] };
    };
    const images = new libheif.HeifDecoder().decode(new Uint8Array(bytes));
    const image = images[0];
    if (!image) throw new Error('HEIC 中没有图像');
    const width = image.get_width();
    const height = image.get_height();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('无法创建画布');
    const imageData = context.createImageData(width, height);
    await new Promise<void>((resolve, reject) => {
      image.display(imageData, (display) => (display ? resolve() : reject(new Error('HEIC 解码失败'))));
    });
    context.putImageData(imageData, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('HEIC 转码失败'))), 'image/png');
    });
    return URL.createObjectURL(blob);
  }
  if (ext === '.tif' || ext === '.tiff') {
    const UTIF = (await import('utif')).default;
    const ifds = UTIF.decode(bytes);
    const first = ifds[0];
    if (!first) throw new Error('TIFF 中没有图像');
    UTIF.decodeImage(bytes, first);
    const rgba = UTIF.toRGBA8(first);
    const canvas = document.createElement('canvas');
    canvas.width = first.width;
    canvas.height = first.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('无法创建画布');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), first.width, first.height), 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error('TIFF 转码失败')), 'image/png');
    });
    return URL.createObjectURL(blob);
  }
  const mime = ext === '.png' ? 'image/png'
    : ext === '.gif' || ext === '.apng' ? (ext === '.apng' ? 'image/apng' : 'image/gif')
      : ext === '.webp' ? 'image/webp'
        : ext === '.bmp' ? 'image/bmp'
          : ext === '.avif' ? 'image/avif'
            : ext === '.ico' || ext === '.cur' ? 'image/x-icon'
              : 'image/jpeg';
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}
