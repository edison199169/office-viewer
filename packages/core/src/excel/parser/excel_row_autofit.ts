import { defaultRowHeightPx } from './excel_metrics';

/** Row height grows with explicit line breaks, using the same default line box as the grid. */
export function autofitRowHeight(text: string, fontName?: string, fontSize = 11): number {
  const lines = Math.max(1, text.split(/\n/).length);
  return defaultRowHeightPx(fontName, fontSize) * lines;
}
