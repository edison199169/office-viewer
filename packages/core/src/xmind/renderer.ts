import MindElixir, { type MindElixirInstance, type Theme } from 'mind-elixir';
import { zh_CN } from 'mind-elixir/i18n';
import mindCss from 'mind-elixir/style.css?inline';
import type { RendererHandle, RendererOptions, RenderPayload, XmindTypeOptions } from '../types';
import { typeOptionsFor } from '../type_options';
import { createOfficeChrome, downloadBytes } from '../ui/office_chrome';
import { parseXmind, type XmindSheet } from './xmind_document';

const DEFAULT_XMIND_BACKGROUND = '#ffffff';
/** Live background changes. The Vue demo select dispatches the same event. */
export const XMIND_BACKGROUND_EVENT = 'office-viewer:xmind-background';

const XMIND_BACKGROUND_PRESETS = [
  { label: '白色', value: '#ffffff' },
  { label: '浅灰', value: '#f3f4f6' },
  { label: '深色', value: '#1f2328' },
] as const;

const EXTRA_MIND_CSS = `
.ov-xmind-host{box-sizing:border-box;position:relative;flex:1 1 auto;min-height:0;width:100%;height:100%}
.map-container.ov-xmind-map{width:100%;height:100%}
.map-container #input-box{background-color:#fff;color:#1f2328}
`;

let mindCssInjected = false;

/**
 * Editable mind map.
 *
 * vscode-office's XmindViewer mounts mind-elixir with `editable`, `contextMenu`,
 * `toolBar`, and `keypress` enabled and `direction: SIDE`, then exports the
 * edited sheets back to `.xmind`. Node edit, add/remove, and drag come from
 * that configuration. The context menu uses mind-elixir's zh_CN pack.
 */
export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  if (!mindCssInjected && typeof document !== 'undefined') {
    mindCssInjected = true;
    const style = document.createElement('style');
    style.dataset.officeViewer = 'mind-elixir';
    style.textContent = mindCss + EXTRA_MIND_CSS;
    document.head.appendChild(style);
  }

  const fileName = payload.fileName || 'map.xmind';
  const readOnly = options.readOnly ?? payload.readOnly ?? true;
  const prefs = typeOptionsFor<XmindTypeOptions>('xmind', options.typeOptions);
  let background = resolveXmindBackground(prefs.background);
  const chrome = createOfficeChrome(options.container, fileName);
  chrome.main.style.overflow = 'hidden';
  chrome.main.style.display = 'flex';
  chrome.main.style.flexDirection = 'column';
  const host = document.createElement('div');
  host.className = 'ov-xmind-host';
  chrome.main.appendChild(host);

  const documentModel = await parseXmind(payload.bytes ?? new ArrayBuffer(0), fileName);
  const sheets = documentModel.sheets;
  let selectedId = sheets[0]?.id ?? '';
  let mind: MindElixirInstance | null = null;
  let backgroundSelect: HTMLSelectElement | null = null;
  let fitted = false;

  const sheetSelect = document.createElement('select');
  sheetSelect.hidden = sheets.length < 2;
  for (const sheet of sheets) {
    const option = document.createElement('option');
    option.value = sheet.id;
    option.textContent = sheet.title || 'Sheet';
    sheetSelect.appendChild(option);
  }

  const syncCurrentSheet = (): XmindSheet[] => {
    if (!mind || !selectedId) return sheets;
    const data = mind.getData();
    const current = sheets.find((sheet) => sheet.id === selectedId);
    if (current) current.data = data;
    return sheets;
  };

  const showSheet = (id: string): void => {
    const sheet = sheets.find((item) => item.id === id) ?? sheets[0];
    if (!sheet) return;
    selectedId = sheet.id;
    sheetSelect.value = sheet.id;
    if (!mind) return;
    mind.refresh(sheet.data);
    mind.clearHistory?.();
    mind.scaleFit();
  };

  syncMapHeight();

  mind = new MindElixir({
    el: host,
    direction: MindElixir.SIDE,
    editable: !readOnly,
    contextMenu: readOnly ? false : { locale: zh_CN },
    toolBar: !readOnly,
    keypress: !readOnly,
    newTopicName: '子主题',
    theme: canvasTheme(background),
    imageProxy: (url: string) => documentModel.resolveImageUrl(url),
  });
  mind.container.classList.add('ov-xmind-map');
  const first = sheets.find((sheet) => sheet.id === selectedId) ?? sheets[0];
  if (first) mind.init(first.data);
  applyBackground(background, true);
  syncMapHeight();

  sheetSelect.addEventListener('change', () => {
    syncCurrentSheet();
    showSheet(sheetSelect.value);
    applyBackground(background, false);
  });
  if (!sheetSelect.hidden) chrome.toolbar.appendChild(sheetSelect);

  const backgroundControl = document.createElement('select');
  backgroundSelect = backgroundControl;
  backgroundControl.setAttribute('aria-label', '画布背景');
  for (const preset of XMIND_BACKGROUND_PRESETS) {
    const option = document.createElement('option');
    option.value = preset.value;
    option.textContent = preset.label;
    backgroundControl.appendChild(option);
  }
  ensureBackgroundOption(backgroundControl, background);
  backgroundControl.value = background;
  backgroundControl.addEventListener('change', () => {
    applyBackground(resolveXmindBackground(backgroundControl.value), true);
  });
  chrome.toolbar.appendChild(backgroundControl);

  const resizeObserver = new ResizeObserver(() => syncMapHeight());
  resizeObserver.observe(options.container);
  resizeObserver.observe(chrome.main);
  window.addEventListener(XMIND_BACKGROUND_EVENT, onExternalBackground);

  const exportBytes = async (): Promise<ArrayBuffer> => {
    const bytes = await documentModel.export(syncCurrentSheet());
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return copy.buffer;
  };

  const saveFile = (): void => {
    void exportBytes().then((buffer) => {
      downloadBytes(buffer, fileName, 'application/vnd.xmind.workbook');
      chrome.setStatus('已导出 .xmind');
    }).catch((reason: unknown) => {
      chrome.setStatus(reason instanceof Error ? reason.message : '导出失败');
    });
  };

  if (!readOnly) {
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = '保存';
    save.addEventListener('click', saveFile);
    chrome.toolbar.appendChild(save);
    window.addEventListener('keydown', onKeyDown);
  }

  function onKeyDown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      saveFile();
    }
  }

  chrome.setStatus(readOnly
    ? '只读'
    : sheets.length > 1
      ? `${sheets.length} 张导图，可编辑`
      : '双击节点编辑，Tab 新增，Delete 删除，可拖拽');

  function previewHeight(): number {
    const mainHeight = chrome.main.clientHeight;
    if (mainHeight > 0) return mainHeight;
    return Math.max(0, options.container.clientHeight - chrome.toolbar.offsetHeight - chrome.status.offsetHeight);
  }

  function syncMapHeight(): void {
    const height = previewHeight();
    if (height > 0) host.style.height = `${height}px`;
    const mapRoot = mind?.container;
    if (mapRoot) {
      mapRoot.style.width = '100%';
      mapRoot.style.height = '100%';
    }
    if (mind && height > 0 && !fitted) {
      fitted = true;
      mind.scaleFit();
    }
  }

  function applyBackground(color: string, notify: boolean): void {
    background = color;
    const mapRoot = mind?.container;
    if (mapRoot) {
      mapRoot.style.setProperty('--bgcolor', color);
      mapRoot.style.backgroundColor = color;
    }
    host.style.backgroundColor = color;
    chrome.main.style.backgroundColor = color;
    if (backgroundSelect) {
      ensureBackgroundOption(backgroundSelect, color);
      if (backgroundSelect.value !== color) backgroundSelect.value = color;
    }
    if (notify) {
      window.dispatchEvent(new CustomEvent(XMIND_BACKGROUND_EVENT, { detail: color }));
    }
  }

  function onExternalBackground(event: Event): void {
    const detail = (event as CustomEvent<string>).detail;
    if (typeof detail !== 'string') return;
    const next = resolveXmindBackground(detail);
    if (next === background) return;
    applyBackground(next, false);
  }

  return {
    destroy() {
      resizeObserver.disconnect();
      window.removeEventListener(XMIND_BACKGROUND_EVENT, onExternalBackground);
      window.removeEventListener('keydown', onKeyDown);
      mind?.destroy();
      mind = null;
      documentModel.dispose();
      chrome.destroy();
    },
    save: exportBytes,
  };
}

function resolveXmindBackground(value: string | undefined): string {
  const color = value?.trim() ?? '';
  if (!color) return DEFAULT_XMIND_BACKGROUND;
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('color', color)) {
    return DEFAULT_XMIND_BACKGROUND;
  }
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) return color.toLowerCase();
  return color;
}

function canvasTheme(color: string): Theme {
  const base = MindElixir.THEME;
  return {
    name: base.name,
    type: 'light',
    palette: [...base.palette],
    cssVar: {
      ...base.cssVar,
      '--bgcolor': color,
    },
  };
}

function ensureBackgroundOption(select: HTMLSelectElement, color: string): void {
  if (Array.from(select.options).some((option) => option.value === color)) return;
  const option = document.createElement('option');
  option.value = color;
  option.textContent = color;
  select.appendChild(option);
}
