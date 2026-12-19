import type { DocxAdapterMount } from '../types';

export { extractDocText } from './doc_legacy';
export { DOCX_I18N_ZH_CN_PATCH, mergeI18n } from './docx_i18n';
export { collectDocxOutline, normalizeHeadingStyleId } from './docx_outline';
export { createOutlineScrollSpy } from './docx_outline_spy';
export { docxPlainText, prepareDocx, readThemeFonts } from './docx_patches';
export {
  applyDocxTableProperties,
  getDocxTableProperties,
  isDocxCursorInTable,
  runDocxTableCommand,
} from './docx_table';
export { openDocxTablePropertiesDialog } from './docx_table_dialog';

let adapter: DocxAdapterMount | null = null;

export function setDocxAdapter(mount: DocxAdapterMount | null): void {
  adapter = mount;
}

export function getDocxAdapter(): DocxAdapterMount | null {
  return adapter;
}
