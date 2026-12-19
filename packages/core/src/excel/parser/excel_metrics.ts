/**
 * Excel layout metrics.
 * Column pixel width = round(width × MDW). MDW comes from baseColWidth,
 * otherwise from the body font (Calibri → 7, CJK faces → 8).
 * Default line height: CJK 11pt → 13.5pt, Latin → 15pt.
 */

const CJK_FONTS = [
  '宋体', '黑体', '微软雅黑', '楷体', '仿宋', '等线', '华文', '幼圆', '隶书',
  'simsun', 'simhei', 'microsoft yahei', 'kaiti', 'fangsong', 'dengxian',
  'noto sans cjk', 'source han', 'pingfang', 'hiragino', 'meiryo', 'malgun',
];

export function isEastAsianFont(fontName: string | undefined): boolean {
  if (!fontName) return false;
  const name = fontName.toLowerCase();
  if (/[\u3400-\u9fff]/.test(fontName)) return true;
  return CJK_FONTS.some((face) => name.includes(face));
}

export function maxDigitWidth(fontName?: string, baseColWidth?: number): number {
  if (baseColWidth && baseColWidth > 0) return baseColWidth;
  if (!fontName || /^calibri$/i.test(fontName)) return 7;
  if (isEastAsianFont(fontName)) return 8;
  return 7;
}

/** File `width` already includes padding. */
export function columnWidthPx(width: number, mdw: number): number {
  if (!Number.isFinite(width) || width <= 0) return 64;
  return Math.round(width * mdw);
}

/** Line height in points for an 11pt body, matching the README rules. */
export function defaultLineHeightPt(fontName: string | undefined, fontSizePt = 11): number {
  const base = isEastAsianFont(fontName) ? 13.5 : 15;
  return (base * fontSizePt) / 11;
}

export function pointsToPixels(points: number): number {
  return Math.round((points * 96) / 72);
}

export function defaultRowHeightPx(fontName: string | undefined, fontSizePt = 11): number {
  return pointsToPixels(defaultLineHeightPt(fontName, fontSizePt));
}
