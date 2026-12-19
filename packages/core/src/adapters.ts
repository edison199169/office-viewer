import type { RendererOptions, RenderPayload, RendererHandle, ViewerPlugin } from './types';

/**
 * Lazy renderer registry. Each format is a dynamic import so unused formats
 * stay out of the first chunk.
 */
export const RENDERERS: Record<string, ViewerPlugin> = {
  docx: plugin('docx', 'Word', ['.docx', '.dotx', '.docm'], true, () => import('./docx/renderer')),
  doc: plugin('doc', 'Word (legacy)', ['.doc'], false, () => import('./docx/renderer')),
  excel: plugin('excel', 'Excel', ['.xlsx', '.xlsm', '.xlsb', '.xls', '.ods', '.csv', '.tsv'], true, () => import('./excel/renderer')),
  pptx: plugin('pptx', 'PowerPoint', ['.pptx', '.pptm'], false, () => import('./pptx/renderer')),
  pdf: plugin('pdf', 'PDF', ['.pdf'], false, () => import('./pdf/renderer')),
  epub: plugin('epub', 'EPUB', ['.epub'], false, () => import('./epub/renderer')),
  image: plugin('image', 'Image', ['.png', '.jpg', '.jpeg', '.jfif', '.pjpeg', '.pjp', '.gif', '.apng', '.webp', '.bmp', '.ico', '.cur', '.tiff', '.tif', '.avif', '.heic', '.heif'], false, () => import('./image/renderer')),
  svg: plugin('svg', 'SVG', ['.svg'], false, () => import('./svg/renderer')),
  video: plugin('video', 'Video', ['.mp4', '.m4v', '.webm', '.ogv', '.mov', '.mkv', '.3gp', '.m3u8'], false, () => import('./media/renderer')),
  audio: plugin('audio', 'Audio', ['.mp3', '.wav', '.ogg', '.oga', '.opus', '.flac', '.m4a', '.aac', '.aif', '.aiff'], false, () => import('./media/renderer')),
  psd: plugin('psd', 'PSD', ['.psd'], false, () => import('./psd/renderer')),
  xmind: plugin('xmind', 'XMind', ['.xmind'], true, () => import('./xmind/renderer')),
  parquet: plugin('parquet', 'Parquet', ['.parquet'], false, () => import('./parquet/renderer')),
  font: plugin('font', 'Font', ['.ttf', '.otf', '.woff', '.woff2'], false, () => import('./font/renderer')),
  icns: plugin('icns', 'ICNS', ['.icns'], false, () => import('./icns/renderer')),
  archive: plugin('archive', 'Archive', ['.zip', '.jar', '.vsix', '.apk', '.crx', '.tar', '.tar.gz', '.tgz', '.rar', '.7z'], false, () => import('./compress/renderer')),
  markdown: plugin('markdown', 'Markdown', ['.md', '.markdown'], true, () => import('./markdown/renderer')),
  html: plugin('html', 'HTML', ['.html', '.htm', '.xhtml'], false, () => import('./html/renderer')),
  http: plugin('http', 'HTTP', ['.http', '.rest'], false, () => import('./http/renderer')),
  class: plugin('class', 'Java class', ['.class'], false, () => import('./javaclass/renderer')),
  text: plugin('text', 'Text', ['.txt', '.log', '.xml', '.yml', '.yaml'], false, () => import('./text/renderer')),
};

type RendererModule = {
  create: (payload: RenderPayload, options: RendererOptions) => Promise<RendererHandle>;
};

function plugin(
  type: string,
  label: string,
  extensions: string[],
  editable: boolean,
  load: () => Promise<RendererModule>,
): ViewerPlugin {
  return {
    type,
    label,
    extensions,
    editable,
    async create(payload, options) {
      const mod = await load();
      return mod.create(payload, options);
    },
  };
}

export function getRenderer(type: string, plugins?: ViewerPlugin[]): ViewerPlugin | undefined {
  return plugins?.find((item) => item.type === type) ?? RENDERERS[type];
}
