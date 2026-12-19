import type { PreviewType } from './types';

export interface BuiltinTypeInfo {
  type: PreviewType;
  label: string;
  extensions: string[];
  editable: boolean;
}

/** Extension → category table described in the project README. */
export const BUILTIN_TYPES: readonly BuiltinTypeInfo[] = [
  { type: 'docx', label: 'Word', extensions: ['.docx', '.dotx', '.docm'], editable: true },
  { type: 'doc', label: 'Word (legacy)', extensions: ['.doc'], editable: false },
  { type: 'excel', label: 'Excel', extensions: ['.xlsx', '.xlsm', '.xlsb', '.xls', '.ods', '.csv', '.tsv'], editable: true },
  { type: 'pptx', label: 'PowerPoint', extensions: ['.pptx', '.pptm'], editable: false },
  { type: 'pdf', label: 'PDF', extensions: ['.pdf'], editable: false },
  { type: 'epub', label: 'EPUB', extensions: ['.epub'], editable: false },
  {
    type: 'image',
    label: 'Image',
    extensions: ['.png', '.jpg', '.jpeg', '.jfif', '.pjpeg', '.pjp', '.gif', '.apng', '.webp', '.bmp', '.ico', '.cur', '.tiff', '.tif', '.avif', '.heic', '.heif'],
    editable: false,
  },
  { type: 'svg', label: 'SVG', extensions: ['.svg'], editable: false },
  { type: 'video', label: 'Video', extensions: ['.mp4', '.m4v', '.webm', '.ogv', '.mov', '.mkv', '.3gp', '.m3u8'], editable: false },
  { type: 'audio', label: 'Audio', extensions: ['.mp3', '.wav', '.ogg', '.oga', '.opus', '.flac', '.m4a', '.aac', '.aif', '.aiff'], editable: false },
  { type: 'psd', label: 'PSD', extensions: ['.psd'], editable: false },
  { type: 'xmind', label: 'XMind', extensions: ['.xmind'], editable: true },
  { type: 'parquet', label: 'Parquet', extensions: ['.parquet'], editable: false },
  { type: 'font', label: 'Font', extensions: ['.ttf', '.otf', '.woff', '.woff2'], editable: false },
  { type: 'icns', label: 'ICNS', extensions: ['.icns'], editable: false },
  { type: 'archive', label: 'Archive', extensions: ['.zip', '.jar', '.vsix', '.apk', '.crx', '.tar', '.tar.gz', '.tgz', '.rar', '.7z'], editable: false },
  { type: 'markdown', label: 'Markdown', extensions: ['.md', '.markdown'], editable: true },
  { type: 'html', label: 'HTML', extensions: ['.html', '.htm', '.xhtml'], editable: false },
  { type: 'http', label: 'HTTP', extensions: ['.http', '.rest'], editable: false },
  { type: 'class', label: 'Java class', extensions: ['.class'], editable: false },
];

const byExt = new Map<string, BuiltinTypeInfo>();
for (const info of BUILTIN_TYPES) {
  for (const ext of info.extensions) byExt.set(ext, info);
}

export function fileStem(fileName: string): string {
  const clean = fileName.split(/[?#]/)[0] ?? fileName;
  return clean.slice(clean.lastIndexOf('/') + 1).slice(clean.lastIndexOf('\\') + 1);
}

export function lookupExtension(fileName: string): BuiltinTypeInfo | undefined {
  const lower = fileStem(fileName).toLowerCase();
  if (lower.endsWith('.tar.gz')) return byExt.get('.tar.gz');
  const dot = lower.lastIndexOf('.');
  if (dot < 0) return undefined;
  return byExt.get(lower.slice(dot));
}

export function extensionOf(fileName: string): string {
  const lower = fileStem(fileName).toLowerCase();
  if (lower.endsWith('.tar.gz')) return '.tar.gz';
  const dot = lower.lastIndexOf('.');
  return dot < 0 ? '' : lower.slice(dot);
}
