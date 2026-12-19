import type { DocxDocLike, DocxHeading, DocxNodeLike } from '../types';

const HEADING_ID = /^(heading)\s*(\d)$/i;
const CN_CHAPTER = /^[一二三四五六七八九十百千]+、/;
const CN_SECTION = /^（[一二三四五六七八九十]+）/;

export function collectDocxOutline(doc: DocxDocLike | null | undefined): DocxHeading[] {
  const headings: DocxHeading[] = [];
  if (!doc || typeof doc.descendants !== 'function') return headings;
  doc.descendants((node, pos) => {
    if (!node || node.isText) return;
    const name = node.type?.name ?? '';
    if (name && name !== 'paragraph' && !/heading/i.test(name)) return;
    const text = (node.textContent || '').trim();
    if (!text) return;
    const level = headingLevel(node, text);
    if (level == null) return;
    headings.push({ level, text, pos });
  });
  return dedupe(headings);
}

function headingLevel(node: DocxNodeLike, text: string): number | null {
  const attrs = node.attrs ?? {};
  const outline = attrs.outlineLvl ?? attrs.outlineLevel;
  if (typeof outline === 'number' && outline >= 0 && outline < 9) return outline + 1;
  const style = String(attrs.styleId ?? attrs.style ?? attrs.paragraphStyle ?? node.type?.name ?? '');
  const match = HEADING_ID.exec(style.replace(/[_-]/g, ' ')) ?? /Heading(\d)/i.exec(style);
  if (match) return Number(match[match.length - 1]);
  if (CN_CHAPTER.test(text)) return 1;
  if (CN_SECTION.test(text)) return 2;
  return null;
}

function dedupe(items: DocxHeading[]): DocxHeading[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.level}:${item.pos}:${item.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Normalize `heading 1` style ids to `Heading1` and fill a missing outline level. */
export function normalizeHeadingStyleId(styleId: string): { id: string; outlineLvl?: number } {
  const match = /heading\s*(\d)/i.exec(styleId);
  if (!match) return { id: styleId };
  const level = Number(match[1]);
  return { id: `Heading${level}`, outlineLvl: Math.max(0, level - 1) };
}
