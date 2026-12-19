import { installNodeBuffer } from './node_buffer';
import './style.css';

installNodeBuffer();

export { RENDERERS, getRenderer } from './adapters';
export { BUILTIN_TYPES, lookupExtension, extensionOf } from './builtin_types';
export { registerRenderer, listRenderers } from './extension';
export { detectType, toArrayBuffer, prepareSource } from './loader';
export { installNodeBuffer } from './node_buffer';
export { registerTypeLabel, matchPlugin } from './plugins';
export { isPluginOnlyExtension, PLUGIN_ONLY_EXTENSIONS } from './plugin_extensions';
export { render, getTypeLabel } from './renderers';
export { typeOptionsFor } from './type_options';
export { createOfficeChrome, injectChromeStyles, downloadBytes } from './ui/office_chrome';

export {
  DOCX_I18N_ZH_CN_PATCH,
  applyDocxTableProperties,
  collectDocxOutline,
  createOutlineScrollSpy,
  getDocxAdapter,
  getDocxTableProperties,
  isDocxCursorInTable,
  mergeI18n,
  openDocxTablePropertiesDialog,
  runDocxTableCommand,
  setDocxAdapter,
} from './docx/index';

export type {
  DocxAdapterInstance,
  DocxAdapterMount,
  DocxAdapterProps,
  DocxEditorViewLike,
  DocxHeading,
  DocxOutlineSpyView,
  DocxTableCommand,
  DocxTableContext,
  DocxTableProperties,
  OutlineMode,
  PageChangePayload,
  PreviewSource,
  PreviewType,
  PreviewTypeLike,
  RenderPayload,
  RenderResult,
  RendererHandle,
  RendererOptions,
  ThemeName,
  ViewerPlugin,
  ViewerTypeOptions,
} from './types';
