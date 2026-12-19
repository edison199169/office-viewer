/**
 * Workbook theme + CJK metrics for the Excel reader.
 * Theme color slots and font roles come from xl/theme/theme1.xml.
 * Column width follows vscode-office (`round(width * MDW + 5)`), with MDW 8 for CJK faces.
 */
import type { SheetData } from '../spreadsheet';
import { loadJSZip } from '../zip_runtime';
import { isEastAsianFont } from './excel_metrics';

export interface WorkbookTheme {
  majorLatin: string;
  minorLatin: string;
  majorEastAsia: string;
  minorEastAsia: string;
  palette: string[];
  mdw: number;
  eastAsian: boolean;
  lineHeightRatio: number;
  defaultRowHeight: number;
  eastAsianFont?: string;
}

const SLOTS = ['dk1', 'lt1', 'dk2', 'lt2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];

let active: WorkbookTheme | null = null;

export function setActiveWorkbookTheme(theme: WorkbookTheme | null): void {
  active = theme;
}

export function getActiveWorkbookTheme(): WorkbookTheme | null {
  return active;
}

export function defaultWorkbookTheme(): WorkbookTheme {
  return {
    majorLatin: 'Calibri Light',
    minorLatin: 'Calibri',
    majorEastAsia: '',
    minorEastAsia: '',
    palette: ['#000000', '#ffffff', '#1f497d', '#eeece1', '#4f81bd', '#c0504d', '#9bbb59', '#8064a2', '#4bacc6', '#f79646', '#0000ff', '#800080'],
    mdw: 7,
    eastAsian: false,
    lineHeightRatio: 15 / 11,
    defaultRowHeight: Math.round((15 * 96) / 72),
  };
}

export async function readWorkbookTheme(buffer: ArrayBuffer): Promise<WorkbookTheme> {
  const theme = defaultWorkbookTheme();
  try {
    const JSZip = await loadJSZip();
    const zip = await JSZip.loadAsync(buffer);
    const xml = await zip.file('xl/theme/theme1.xml')?.async('string');
    if (!xml) return theme;
    const palette = readPalette(xml);
    if (palette.length === SLOTS.length) theme.palette = palette;
    const major = xml.match(/<a:majorFont[\s\S]*?<\/a:majorFont>/)?.[0] ?? '';
    const minor = xml.match(/<a:minorFont[\s\S]*?<\/a:minorFont>/)?.[0] ?? '';
    theme.majorLatin = fontFace(major, 'latin') || theme.majorLatin;
    theme.minorLatin = fontFace(minor, 'latin') || theme.minorLatin;
    theme.majorEastAsia = fontFace(major, 'ea');
    theme.minorEastAsia = fontFace(minor, 'ea');
  } catch {
    return theme;
  }
  const ea = theme.minorEastAsia || theme.majorEastAsia;
  const eastAsian = isEastAsianFont(ea) || isEastAsianFont(theme.minorLatin);
  theme.eastAsian = eastAsian;
  theme.eastAsianFont = eastAsian && ea ? ea : undefined;
  const linePt = eastAsian ? 13.5 : 15;
  theme.lineHeightRatio = linePt / 11;
  theme.defaultRowHeight = Math.round((linePt * 96) / 72);
  theme.mdw = eastAsian ? 8 : 7;
  return theme;
}

export function applyWorkbookMetrics(sheets: SheetData[], theme: WorkbookTheme): void {
  for (const sheet of sheets) {
    sheet.lineHeightRatio = theme.lineHeightRatio;
    sheet.defaultRowHeight = theme.defaultRowHeight;
    if (theme.eastAsianFont) sheet.eastAsianFont = theme.eastAsianFont;
  }
}

export function themeColorToHex(color: { theme?: number; tint?: number; indexed?: number } | undefined): string | undefined {
  if (!color || !active) return undefined;
  if (typeof color.theme === 'number') {
    const base = active.palette[color.theme];
    if (!base) return undefined;
    return applyTint(base, color.tint ?? 0);
  }
  return undefined;
}

function fontFace(block: string, tag: 'latin' | 'ea'): string {
  return block.match(new RegExp(`<a:${tag}[^>]*typeface="([^"]*)"`))?.[1]?.trim() ?? '';
}

function readPalette(xml: string): string[] {
  const scheme = xml.match(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/)?.[0] ?? '';
  return SLOTS.map((slot) => {
    const block = scheme.match(new RegExp(`<a:${slot}[\\s\\S]*?</a:${slot}>`))?.[0] ?? '';
    const srgb = block.match(/srgbClr val="([0-9A-Fa-f]{6})"/);
    if (srgb) return `#${srgb[1].toLowerCase()}`;
    const last = block.match(/lastClr="([0-9A-Fa-f]{6})"/);
    if (last) return `#${last[1].toLowerCase()}`;
    if (slot === 'lt1') return '#ffffff';
    return '#000000';
  });
}

function applyTint(hex: string, tint: number): string {
  if (!tint) return hex;
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);
  if (tint < 0) hsl[2] *= 1 + tint;
  else hsl[2] = hsl[2] * (1 - tint) + tint;
  return rgbToHex(hslToRgb(hsl));
}

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace('#', '');
  return [0, 2, 4].map((index) => parseInt(raw.slice(index, index + 2), 16) / 255) as [number, number, number];
}

function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb.map((channel) => Math.round(Math.min(1, Math.max(0, channel)) * 255).toString(16).padStart(2, '0')).join('')}`;
}

function rgbToHsl(rgb: [number, number, number]): [number, number, number] {
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(hsl: [number, number, number]): [number, number, number] {
  const [h, s, l] = hsl;
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t: number) => {
    let n = t;
    if (n < 0) n += 1;
    if (n > 1) n -= 1;
    if (n < 1 / 6) return p + (q - p) * 6 * n;
    if (n < 1 / 2) return q;
    if (n < 2 / 3) return p + (q - p) * (2 / 3 - n) * 6;
    return p;
  };
  return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)];
}
