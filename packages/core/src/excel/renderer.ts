import { extensionOf } from '../builtin_types';
import type { ExcelTypeOptions, RendererHandle, RendererOptions, RenderPayload } from '../types';
import { typeOptionsFor } from '../type_options';
import { downloadBytes } from '../ui/office_chrome';
import viewerCss from './excel_viewer.css?inline';
import { detectCsvEncoding } from './parser/csvEncoding';
import { initExcelLocale, t } from './parser/excel_i18n';
import { hasFormattingChanged, buildFormattingSnapshot, MIN_VIEW_COLS, MIN_VIEW_ROWS } from './parser/excel_meta';
import { loadSheets } from './parser/excel_reader';
import { export_xlsx } from './parser/excel_writer';
import { parseSpreadsheetLink } from './parser/excel_hyperlink';
import Spreadsheet from './spreadsheet';

let viewerStylesInjected = false;

function injectViewerStyles(): void {
  if (viewerStylesInjected || typeof document === 'undefined') return;
  if (document.querySelector('style[data-office-viewer="excel-viewer"]')) {
    viewerStylesInjected = true;
    return;
  }
  viewerStylesInjected = true;
  const style = document.createElement('style');
  style.dataset.officeViewer = 'excel-viewer';
  style.textContent = viewerCss;
  document.head.appendChild(style);
}

function label(key: string, fallback: string): string {
  const value = t(key);
  return !value || value === key ? fallback : value;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  initExcelLocale();
  injectViewerStyles();
  const bytes = payload.bytes ?? new ArrayBuffer(0);
  const fileName = payload.fileName || 'workbook.xlsx';
  const ext = extensionOf(fileName).replace(/^\./, '').toLowerCase();
  const readOnly = options.readOnly ?? payload.readOnly ?? true;
  const excelOptions = typeOptionsFor<ExcelTypeOptions>('excel', options.typeOptions);
  const csvEncoding = /^(csv|tsv)$/.test(ext) ? detectCsvEncoding(bytes) : 'utf8';
  let csvDelimiter = ext === 'tsv' ? '\t' : ',';

  const host = document.createElement('div');
  host.className = options.theme === 'dark' ? 'excel-viewer excel-viewer--dark' : 'excel-viewer';
  options.container.appendChild(host);

  const loaded = await loadSheets(bytes, ext ? `.${ext}` : '');
  if (loaded.csvDelimiter) csvDelimiter = loaded.csvDelimiter;
  const viewRowLen = Math.max(loaded.maxLength ?? 0, MIN_VIEW_ROWS);
  const viewColLen = Math.max(loaded.maxCols ?? 0, MIN_VIEW_COLS);

  const findBar = document.createElement('div');
  findBar.className = 'excel-find';
  findBar.hidden = true;
  const findInput = document.createElement('input');
  findInput.type = 'search';
  findInput.placeholder = label('findReplace.placeholder', '查找');
  const replaceInput = document.createElement('input');
  replaceInput.placeholder = label('findReplace.replacePlaceholder', '替换为');
  const status = document.createElement('span');
  findBar.append(findInput, replaceInput, status);
  host.appendChild(findBar);

  const grid = document.createElement('div');
  grid.className = 'excel-grid';
  host.appendChild(grid);

  const toast = document.createElement('div');
  toast.className = 'excel-toast';
  toast.hidden = true;
  host.appendChild(toast);
  let toastTimer = 0;
  const showToast = (message: string) => {
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 1800);
  };

  const spreadsheet = new Spreadsheet(grid, {
    mode: readOnly ? 'read' : 'edit',
    showToolbar: excelOptions.showToolbar ?? true,
    showGrid: excelOptions.showGrid ?? true,
    showContextmenu: !readOnly,
    showBottomBar: true,
    showEditInVSCode: false,
    extendToolbar: {
      right: [{
        tip: label('viewer.autoFitColumns', '自动调整列宽'),
        el: (() => {
          const button = document.createElement('span');
          button.textContent = 'AF';
          button.className = 'excel-autofit-badge';
          return button;
        })(),
        onClick: () => {
          spreadsheet.autoFitColumns();
          if (!readOnly) spreadsheet.setSaveEnabled(true);
          showToast(label('viewer.autoFitDone', '已按内容调整列宽'));
        },
      }],
    },
    row: { len: viewRowLen, height: 30 },
    col: { len: viewColLen },
    view: {
      height: () => Math.max(320, grid.clientHeight || host.clientHeight || 640),
      width: () => grid.clientWidth || host.clientWidth || 960,
    },
  });
  spreadsheet.loadData(loaded.sheets.length > 0 ? loaded.sheets : [{ name: 'Sheet1' }]);
  const initialFormatting = buildFormattingSnapshot(spreadsheet.getData());

  const reportPage = () => {
    const total = Math.max(1, spreadsheet.getData().length);
    options.onPageChange?.({ index: spreadsheet.getActiveSheetIndex(), total });
  };
  spreadsheet.onSheetChange(() => reportPage());
  reportPage();

  let currentMatch: { sheetIndex: number; ri: number; ci: number } | null = null;
  const runFind = (backward = false) => {
    const query = findInput.value;
    if (!query) {
      status.textContent = '';
      return;
    }
    const match = currentMatch
      ? spreadsheet.findNext(query, currentMatch, {}, backward)
      : spreadsheet.findFirst(query);
    if (!match) {
      currentMatch = null;
      status.textContent = label('findReplace.notFound', '未找到');
      return;
    }
    currentMatch = match;
    spreadsheet.gotoMatch(match);
    const count = spreadsheet.findAll(query).length;
    status.textContent = `${count}`;
  };

  const button = (text: string, action: () => void) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = text;
    el.addEventListener('click', action);
    return el;
  };
  findBar.append(
    button(label('findReplace.next', '下一个'), () => runFind(false)),
    button(label('findReplace.previous', '上一个'), () => runFind(true)),
    button(label('findReplace.replace', '替换'), () => {
      if (!currentMatch || readOnly) return;
      spreadsheet.replaceAt(currentMatch, findInput.value, replaceInput.value);
      runFind(false);
    }),
    button(label('findReplace.replaceAll', '全部替换'), () => {
      if (readOnly) return;
      const count = spreadsheet.replaceAll(findInput.value, replaceInput.value);
      showToast(label('findReplace.replacedCount', `已替换 ${count} 处`).replace('{}', String(count)));
    }),
    button(label('findReplace.close', '关闭'), () => { findBar.hidden = true; }),
  );
  findInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runFind(event.shiftKey);
    }
  });

  const openFind = (mode: 'find' | 'replace') => {
    findBar.hidden = false;
    replaceInput.hidden = mode === 'find' || readOnly;
    findInput.focus();
    findInput.select();
  };

  const onKey = (event: KeyboardEvent) => {
    if (!host.contains(document.activeElement) && event.target !== document.body) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === 'f') {
      event.preventDefault();
      openFind('find');
    } else if ((event.ctrlKey || event.metaKey) && key === 'h') {
      event.preventDefault();
      openFind(readOnly ? 'find' : 'replace');
    } else if ((event.ctrlKey || event.metaKey) && event.altKey && event.code === 'Digit0') {
      event.preventDefault();
      spreadsheet.autoFitColumns();
    }
  };
  host.addEventListener('keydown', onKey);

  const save = async () => {
    let target = ext || 'xlsx';
    const sheets = spreadsheet.getData();
    if (target !== 'xlsx' && target !== 'xlsm' && hasFormattingChanged(initialFormatting, sheets)) {
      const useXlsx = window.confirm(label('viewer.formatCannotPreserveContent', '当前格式不能保留样式。另存为 xlsx？').replace('{}', target.toUpperCase()));
      if (useXlsx) target = 'xlsx';
    }
    const out = await export_xlsx(spreadsheet, target, csvEncoding, undefined, csvDelimiter);
    return toArrayBuffer(out);
  };

  spreadsheet.on('save', () => {
    void save().then((buffer) => {
      const name = /\.(xlsx|xlsm)$/i.test(fileName) ? fileName : fileName.replace(/\.[^.]+$/, '') + '.xlsx';
      downloadBytes(buffer, name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      showToast(label('viewer.saveSuccess', '保存成功'));
    }).catch((error: unknown) => {
      showToast(error instanceof Error ? error.message : String(error));
    });
  });
  spreadsheet.onOpenLink((linkPayload) => {
    const parsed = parseSpreadsheetLink(linkPayload.link);
    if (parsed.type === 'internal') spreadsheet.followHyperlink(linkPayload);
    else window.open(parsed.url, '_blank', 'noopener');
  });
  spreadsheet.onProtectedCellDblClick(() => showToast(label('viewer.protectedCell', '被保护单元格不支持此功能')));
  spreadsheet.onValidationError((message) => showToast(message));
  if (!readOnly) {
    spreadsheet.on('change', () => spreadsheet.setSaveEnabled(true));
  }

  const observer = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => spreadsheet.reload())
    : null;
  observer?.observe(host);

  return {
    destroy() {
      observer?.disconnect();
      host.removeEventListener('keydown', onKey);
      window.clearTimeout(toastTimer);
      spreadsheet.destroy();
      host.remove();
    },
    save,
    getPage() {
      return { index: spreadsheet.getActiveSheetIndex(), total: Math.max(1, spreadsheet.getData().length) };
    },
  };
}
