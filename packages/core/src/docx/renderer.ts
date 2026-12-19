import { extensionOf } from '../builtin_types';
import type { DocxHeading, DocxTableContext, RendererHandle, RendererOptions, RenderPayload } from '../types';
import { createOfficeChrome, downloadBytes, fillOutline } from '../ui/office_chrome';
import { extractDocText } from './doc_legacy';
import { docxPlainText, prepareDocx } from './docx_patches';
import { getDocxAdapter } from './index';
import { openDocxTablePropertiesDialog } from './docx_table_dialog';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const fileName = payload.fileName || 'document.docx';
  const bytes = payload.bytes ?? new ArrayBuffer(0);
  const legacy = payload.type === 'doc' || extensionOf(fileName) === '.doc';
  const readOnly = options.readOnly ?? payload.readOnly ?? true;
  const chrome = createOfficeChrome(options.container, fileName);
  if (legacy) {
    const text = extractDocText(bytes) || '未能从该 .doc 文件中提取正文。';
    const note = document.createElement('div');
    note.className = 'ov-note';
    note.textContent = '旧版 .doc 只提取正文文本，不保留版式。';
    const pre = document.createElement('pre');
    pre.className = 'ov-pre';
    pre.textContent = text;
    chrome.main.append(note, pre);
    chrome.setStatus('只读文本');
    return { destroy: () => chrome.destroy() };
  }

  const prepared = await prepareDocx(bytes);
  const adapter = getDocxAdapter();
  if (!adapter) {
    const text = await docxPlainText(prepared);
    const note = document.createElement('div');
    note.className = 'ov-note';
    note.textContent = '当前没有挂载 Word 编辑器适配器，显示的是文档纯文本。在 Vue / React 组件里会使用 docx-editor。';
    const pre = document.createElement('pre');
    pre.className = 'ov-pre';
    pre.textContent = text || '（空文档）';
    chrome.main.append(note, pre);
    return { destroy: () => chrome.destroy() };
  }

  const outlineMode = options.outlineMode ?? 'custom';
  let headings: DocxHeading[] = [];
  let activePos: number | undefined;
  let tableContext: DocxTableContext = { inTable: false, properties: null };
  const tableBar = document.createElement('div');
  tableBar.hidden = true;
  chrome.toolbar.appendChild(tableBar);

  const instance = adapter(chrome.main, {
    documentBuffer: prepared,
    documentName: fileName,
    readOnly,
    mode: readOnly ? 'viewing' : 'editing',
    colorMode: options.theme ?? 'light',
    showOutline: outlineMode === 'builtin',
    showOutlineButton: outlineMode === 'builtin',
    showToolbar: options.showToolbar !== false,
    onTableContextChange: (ctx) => {
      tableContext = ctx;
      renderTableBar();
    },
    onOutlineChange: (next) => {
      headings = next;
      if (outlineMode === 'custom') {
        chrome.setOutlineVisible(headings.length > 0);
        fillOutline(chrome.outline, headings, (pos) => instance.gotoHeading(pos), activePos);
      }
    },
    onOutlineActiveChange: (pos) => {
      activePos = pos;
      if (outlineMode === 'custom') fillOutline(chrome.outline, headings, (p) => instance.gotoHeading(p), activePos);
    },
    onSave: (buffer) => downloadBytes(buffer, fileName, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
  });

  if (!readOnly) {
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = '保存';
    save.addEventListener('click', () => {
      void instance.save().then((buffer) => {
        if (buffer) downloadBytes(buffer, fileName, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      });
    });
    chrome.toolbar.appendChild(save);
  }

  function renderTableBar(): void {
    tableBar.replaceChildren();
    if (readOnly || !tableContext.inTable) {
      tableBar.hidden = true;
      return;
    }
    tableBar.hidden = false;
    const commands: { label: string; run: () => void }[] = [
      { label: '选择整表', run: () => instance.runTableCommand('selectTable') },
      { label: '选择行', run: () => instance.runTableCommand('selectRow') },
      { label: '选择列', run: () => instance.runTableCommand('selectColumn') },
      { label: '上方插入行', run: () => instance.runTableCommand('insertRowAbove') },
      { label: '下方插入行', run: () => instance.runTableCommand('insertRowBelow') },
      { label: '左侧插入列', run: () => instance.runTableCommand('insertColumnLeft') },
      { label: '右侧插入列', run: () => instance.runTableCommand('insertColumnRight') },
      { label: '平均分布各列', run: () => instance.runTableCommand('distributeColumns') },
      { label: '表格属性', run: () => openDocxTablePropertiesDialog(chrome.root, tableContext.properties, (properties) => instance.applyTableProperties(properties)) },
    ];
    for (const command of commands) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = command.label;
      button.addEventListener('click', command.run);
      tableBar.appendChild(button);
    }
  }

  chrome.setStatus(readOnly ? '只读' : '可编辑');
  return {
    destroy() {
      instance.destroy();
      chrome.destroy();
    },
    save: () => instance.save(),
  };
}
