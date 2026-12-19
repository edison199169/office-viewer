import JSZip from 'jszip';
import { normalizeHeadingStyleId } from './docx_outline';
import { DEFAULT_THEME_FONTS, type ThemeFonts } from '../excel/parser/theme';

const STANDARD_STYLES: { id: string; name: string; outline?: number }[] = [
  { id: 'Normal', name: '正文' },
  { id: 'Heading1', name: '标题 1', outline: 0 },
  { id: 'Heading2', name: '标题 2', outline: 1 },
  { id: 'Heading3', name: '标题 3', outline: 2 },
  { id: 'Heading4', name: '标题 4', outline: 3 },
  { id: 'Heading5', name: '标题 5', outline: 4 },
  { id: 'Heading6', name: '标题 6', outline: 5 },
  { id: 'Heading7', name: '标题 7', outline: 6 },
  { id: 'Heading8', name: '标题 8', outline: 7 },
  { id: 'Heading9', name: '标题 9', outline: 8 },
  { id: 'Quote', name: '引用' },
  { id: 'ListParagraph', name: '列表段落' },
  { id: 'Header', name: '页眉' },
  { id: 'Footer', name: '页脚' },
  { id: 'Caption', name: '题注' },
  { id: 'TOC1', name: '目录 1', outline: 0 },
];

/** Resolve theme fonts and fill the standard style set before the editor opens the document. */
export async function prepareDocx(bytes: ArrayBuffer): Promise<ArrayBuffer> {
  try {
    const zip = await JSZip.loadAsync(bytes);
    const themeXml = await zip.file('word/theme/theme1.xml')?.async('string');
    const fonts = themeXml ? readThemeFonts(themeXml) : DEFAULT_THEME_FONTS;
    const stylesPath = 'word/styles.xml';
    const stylesXml = await zip.file(stylesPath)?.async('string');
    if (stylesXml) {
      zip.file(stylesPath, patchStyles(stylesXml, fonts));
    }
    const documentPath = 'word/document.xml';
    const documentXml = await zip.file(documentPath)?.async('string');
    if (documentXml) zip.file(documentPath, normalizeDocumentStyles(documentXml));
    return await zip.generateAsync({ type: 'arraybuffer' });
  } catch {
    return bytes;
  }
}

export function readThemeFonts(themeXml: string): ThemeFonts {
  const pick = (script: string, role: 'major' | 'minor'): string | undefined => {
    const block = new RegExp(`<a:${role}Font[\\s\\S]*?</a:${role}Font>`).exec(themeXml)?.[0] ?? '';
    const face = new RegExp(`<a:${script}[^>]*typeface="([^"]+)"`).exec(block)?.[1];
    return face;
  };
  return {
    majorLatin: pick('latin', 'major') || DEFAULT_THEME_FONTS.majorLatin,
    minorLatin: pick('latin', 'minor') || DEFAULT_THEME_FONTS.minorLatin,
    majorEastAsia: pick('ea', 'major') || DEFAULT_THEME_FONTS.majorEastAsia,
    minorEastAsia: pick('ea', 'minor') || DEFAULT_THEME_FONTS.minorEastAsia,
  };
}

function patchStyles(xml: string, fonts: ThemeFonts): string {
  let next = xml.replace(/w:styleId="([^"]+)"/g, (full, id: string) => {
    const normalized = normalizeHeadingStyleId(id);
    return normalized.id === id ? full : `w:styleId="${normalized.id}"`;
  });
  const missing = STANDARD_STYLES.filter((style) => !next.includes(`w:styleId="${style.id}"`));
  if (missing.length === 0) return next;
  const blocks = missing.map((style) => styleXml(style, fonts)).join('');
  if (next.includes('</w:styles>')) return next.replace('</w:styles>', `${blocks}</w:styles>`);
  return next;
}

function styleXml(style: { id: string; name: string; outline?: number }, fonts: ThemeFonts): string {
  const outline = style.outline == null ? '' : `<w:pPr><w:outlineLvl w:val="${style.outline}"/></w:pPr>`;
  return `<w:style w:type="paragraph" w:styleId="${style.id}"><w:name w:val="${style.name}"/><w:rPr><w:rFonts w:ascii="${fonts.minorLatin}" w:hAnsi="${fonts.minorLatin}" w:eastAsia="${fonts.minorEastAsia}"/></w:rPr>${outline}</w:style>`;
}

function normalizeDocumentStyles(xml: string): string {
  return xml.replace(/w:val="(heading\s*\d)"/gi, (_full, id: string) => {
    return `w:val="${normalizeHeadingStyleId(id).id}"`;
  });
}

export async function docxPlainText(bytes: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(bytes);
  const xml = await zip.file('word/document.xml')?.async('string');
  if (!xml) return '';
  return xml
    .replace(/<w:p[ >]/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
