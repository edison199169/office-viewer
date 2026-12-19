/**
 * Canvas colors for the spreadsheet engine.
 * CSS variables are read from `.excel-viewer`, matching cweijan/vscode-office theme.ts.
 * Theme font roles are resolved for callers that still name a scheme instead of a face.
 */

export interface ThemeFonts {
  majorLatin: string;
  minorLatin: string;
  majorEastAsia: string;
  minorEastAsia: string;
}

export const DEFAULT_THEME_FONTS: ThemeFonts = {
  majorLatin: 'Calibri Light',
  minorLatin: 'Calibri',
  majorEastAsia: '等线 Light',
  minorEastAsia: '等线',
};

const THEME_ALIASES: Record<string, keyof ThemeFonts> = {
  majorascii: 'majorLatin',
  majorhansi: 'majorLatin',
  minorascii: 'minorLatin',
  minorhansi: 'minorLatin',
  majorea: 'majorEastAsia',
  minorea: 'minorEastAsia',
  major: 'majorLatin',
  minor: 'minorLatin',
};

/** Resolve `asciiTheme="minorHAnsi"` or a theme id written directly as a font name. */
export function resolveThemeFont(token: string | undefined, theme: ThemeFonts = DEFAULT_THEME_FONTS): string | undefined {
  if (!token) return undefined;
  const key = THEME_ALIASES[token.replace(/\s+/g, '').toLowerCase()];
  if (key) return theme[key];
  return token;
}

export function getExcelThemeColor(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const root = document.querySelector('.excel-viewer') ?? document.documentElement;
  const value = getComputedStyle(root).getPropertyValue(name).trim();
  return value || fallback;
}

export function resolveExcelCellBg(bgcolor?: string): string {
  if (!bgcolor || bgcolor === '#ffffff' || bgcolor === '#fff') {
    return getExcelThemeColor('--excel-cell-bg', '#ffffff');
  }
  return bgcolor;
}

export function resolveExcelCellColor(color?: string): string {
  if (!color || color === '#0a0a0a' || color === '#000000' || color === '#000') {
    return getExcelThemeColor('--excel-fg', '#0a0a0a');
  }
  return color;
}
