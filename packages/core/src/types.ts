/**
 * Public types for @ocean-office-viewer/core.
 * Framework packages and plugins import these contracts.
 */

export type PreviewSource = string | ArrayBuffer | Uint8Array | Blob;

export type OutlineMode = 'custom' | 'builtin';

export type ThemeName = 'light' | 'dark';

/** Built-in categories. Plugins may introduce additional type ids. */
export type PreviewType =
  | 'docx'
  | 'doc'
  | 'excel'
  | 'pptx'
  | 'pdf'
  | 'epub'
  | 'image'
  | 'svg'
  | 'video'
  | 'audio'
  | 'psd'
  | 'xmind'
  | 'parquet'
  | 'font'
  | 'icns'
  | 'archive'
  | 'markdown'
  | 'html'
  | 'http'
  | 'class'
  | 'text'
  | 'unknown';

export type PreviewTypeLike = PreviewType | (string & {});

export interface PageChangePayload {
  index: number;
  total: number;
}

export interface VideoTypeOptions {
  autoplay?: boolean;
  controls?: boolean;
  muted?: boolean;
  loop?: boolean;
}

export interface PdfTypeOptions {
  showThumbnails?: boolean;
  scale?: number;
}

export interface ImageTypeOptions {
  fit?: 'contain' | 'cover' | 'actual';
}

export interface ExcelTypeOptions {
  showToolbar?: boolean;
  showGrid?: boolean;
}

export interface MarkdownTypeOptions {
  /**
   * Ignored as a marked HTML preview. Markdown always opens in Vditor.
   * When true, the editor stays read-only even if the viewer is editable.
   */
  preview?: boolean;
  /** vscode-office `editMode`. `wysiwyg` is the default; `ir` is instant rendering. */
  mode?: 'wysiwyg' | 'ir';
}

export interface XmindTypeOptions {
  /** Canvas background as a CSS color. Default `#ffffff`. */
  background?: string;
}

export interface ViewerTypeOptions {
  video?: VideoTypeOptions;
  audio?: VideoTypeOptions;
  pdf?: PdfTypeOptions;
  image?: ImageTypeOptions;
  excel?: ExcelTypeOptions;
  markdown?: MarkdownTypeOptions;
  xmind?: XmindTypeOptions;
}

export interface RenderPayload {
  source: PreviewSource;
  fileName?: string;
  readOnly?: boolean;
  type?: PreviewTypeLike;
  /** Present once `render()` has loaded the bytes. URL sources also keep `sourceUrl`. */
  bytes?: ArrayBuffer;
  sourceUrl?: string;
}

export interface RendererOptions {
  container: HTMLElement;
  readOnly?: boolean;
  zoom?: number;
  theme?: ThemeName;
  outlineMode?: OutlineMode;
  typeOptions?: ViewerTypeOptions;
  plugins?: ViewerPlugin[];
  pdfWorkerSrc?: string;
  showToolbar?: boolean;
  onPageChange?: (payload: PageChangePayload) => void;
}

export interface RendererHandle {
  destroy: () => void;
  save?: () => Promise<ArrayBuffer | Blob | undefined>;
  getPage?: () => PageChangePayload | null;
}

export interface RenderResult extends RendererHandle {
  type: PreviewTypeLike;
}

export interface ViewerPlugin {
  type: string;
  label: string;
  extensions: string[];
  editable?: boolean;
  create: (payload: RenderPayload, options: RendererOptions) => Promise<RendererHandle>;
}

export interface DocxHeading {
  level: number;
  text: string;
  pos: number;
}

export type DocxTableCommand =
  | 'selectTable'
  | 'selectRow'
  | 'selectColumn'
  | 'insertRowAbove'
  | 'insertRowBelow'
  | 'insertColumnLeft'
  | 'insertColumnRight'
  | 'distributeColumns';

export interface DocxTableProperties {
  widthType?: 'auto' | 'dxa' | 'pct';
  /** Width in pixels when widthType is dxa, or percent when pct. */
  width?: number;
  alignment?: 'left' | 'center' | 'right';
}

export interface DocxTableContext {
  inTable: boolean;
  properties: DocxTableProperties | null;
}

/** Structural view of the editor's ProseMirror EditorView. */
export interface DocxEditorViewLike {
  state: {
    doc: DocxDocLike;
    selection: DocxSelectionLike;
    schema: { nodes: Record<string, { create: (attrs: unknown, content?: unknown) => DocxNodeLike }> };
    tr: DocxTransactionLike;
  };
  dispatch: (tr: DocxTransactionLike) => void;
  focus?: () => void;
  dom?: HTMLElement;
}

export interface DocxDocLike {
  textContent?: string;
  content?: { size: number };
  nodeAt?: (pos: number) => DocxNodeLike | null;
  descendants: (f: (node: DocxNodeLike, pos: number, parent: DocxNodeLike | null) => boolean | void) => void;
  resolve: (pos: number) => DocxResolvedPos;
}

export interface DocxNodeLike {
  type: { name: string; spec?: { tableRole?: string }; create: (attrs: unknown, content?: unknown) => DocxNodeLike };
  attrs?: Record<string, unknown>;
  text?: string | null;
  textContent: string;
  isText?: boolean;
  isBlock?: boolean;
  nodeSize: number;
  childCount: number;
  content?: unknown;
  child: (index: number) => DocxNodeLike;
  forEach: (f: (node: DocxNodeLike, offset: number, index: number) => void) => void;
  copy: (content: unknown) => DocxNodeLike;
}

export interface DocxResolvedPos {
  depth: number;
  pos: number;
  node: (depth: number) => DocxNodeLike;
  before: (depth: number) => number;
  index: (depth: number) => number;
  start: (depth: number) => number;
}

export interface DocxSelectionLike {
  from: number;
  to: number;
  $from?: DocxResolvedPos;
  $anchorCell?: DocxResolvedPos;
  $headCell?: DocxResolvedPos;
  constructor: { create?: (doc: DocxDocLike, anchor: number, head: number) => DocxSelectionLike };
}

export interface DocxTransactionLike {
  setSelection: (selection: DocxSelectionLike) => DocxTransactionLike;
  insert: (pos: number, node: DocxNodeLike) => DocxTransactionLike;
  replaceWith: (from: number, to: number, node: DocxNodeLike) => DocxTransactionLike;
  setNodeMarkup: (pos: number, type: unknown, attrs: Record<string, unknown>) => DocxTransactionLike;
  doc: DocxDocLike;
}

export interface DocxOutlineSpyView {
  dom?: HTMLElement;
  state?: { doc?: DocxDocLike };
}

export interface DocxAdapterProps {
  documentBuffer: ArrayBuffer;
  documentName?: string;
  documentNameEditable?: boolean;
  readOnly?: boolean;
  mode?: 'viewing' | 'editing';
  colorMode?: ThemeName;
  showFileOpen?: boolean;
  showHelpMenu?: boolean;
  showMenuBar?: boolean;
  showToolbar?: boolean;
  showRuler?: boolean;
  showZoomControl?: boolean;
  showOutline?: boolean;
  showOutlineButton?: boolean;
  commentsSidebarOpen?: boolean;
  onTableContextChange?: (ctx: DocxTableContext) => void;
  onOutlineChange?: (headings: DocxHeading[]) => void;
  onOutlineActiveChange?: (pos: number) => void;
  onChange?: () => void;
  onSave?: (buffer: ArrayBuffer) => void;
}

export interface DocxAdapterInstance {
  save: () => Promise<ArrayBuffer | undefined>;
  runTableCommand: (command: DocxTableCommand) => void;
  applyTableProperties: (properties: DocxTableProperties) => boolean;
  gotoHeading: (pos: number) => void;
  destroy: () => void;
}

export type DocxAdapterMount = (container: HTMLElement, props: DocxAdapterProps) => DocxAdapterInstance;
