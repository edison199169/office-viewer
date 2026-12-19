import Vditor from 'vditor';
import vditorCss from 'vditor/dist/index.css?inline';
import luteUrl from 'vditor/dist/js/lute/lute.min.js?url';
import type { MarkdownTypeOptions, RendererHandle, RendererOptions, RenderPayload } from '../types';
import { typeOptionsFor } from '../type_options';
import { createOfficeChrome, decodeText, downloadBytes } from '../ui/office_chrome';

let vditorCssInjected = false;

/**
 * WYSIWYG Markdown editor.
 *
 * vscode-office's MarkdownEditorProvider (MIT, Copyright (c) 2020 Weijan Chen)
 * loads Vditor with `editMode` defaulting to `wysiwyg` (instant rendering is `ir`)
 * and writes `getValue()` back through the `save` message. Vditor's own default
 * locale is `zh_CN`; the extension forwards `vscode.env.language`. This viewer
 * uses `zh_CN` so the toolbar matches the Chinese chrome.
 */
export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  if (!vditorCssInjected && typeof document !== 'undefined') {
    vditorCssInjected = true;
    const style = document.createElement('style');
    style.dataset.officeViewer = 'vditor';
    style.textContent = vditorCss;
    document.head.appendChild(style);
  }

  const fileName = payload.fileName || 'notes.md';
  const readOnly = options.readOnly ?? payload.readOnly ?? true;
  const prefs = typeOptionsFor<MarkdownTypeOptions>('markdown', options.typeOptions);
  const locked = readOnly || prefs.preview === true;
  const mode = prefs.mode === 'ir' ? 'ir' : 'wysiwyg';
  const chrome = createOfficeChrome(options.container, fileName);
  chrome.main.style.overflow = 'hidden';
  chrome.main.style.display = 'flex';
  chrome.main.style.flexDirection = 'column';

  let text = decodeText(payload.bytes ?? new ArrayBuffer(0));
  let ready = false;
  let destroyed = false;
  const host = document.createElement('div');
  host.className = 'ov-vditor';
  host.style.cssText = 'flex:1;min-height:0;height:100%';
  chrome.main.appendChild(host);

  const current = (): string => {
    if (!ready) return text;
    try {
      return editor.getValue();
    } catch {
      return text;
    }
  };

  const editor = new Vditor(host, {
    value: text,
    mode,
    lang: 'zh_CN',
    height: '100%',
    width: '100%',
    placeholder: '开始编写 Markdown',
    cache: { enable: false, id: `ov-md-${fileName}` },
    _lutePath: luteUrl,
    outline: { enable: true, position: 'left' },
    toolbarConfig: { pin: true },
    toolbar: [
      'outline',
      'headings',
      'bold',
      'italic',
      'strike',
      'link',
      '|',
      'list',
      'ordered-list',
      'check',
      'quote',
      'line',
      'code',
      'inline-code',
      '|',
      'table',
      '|',
      'undo',
      'redo',
      '|',
      'edit-mode',
      'fullscreen',
    ],
    input(value) {
      text = value;
    },
    keydown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!locked) downloadBytes(markdownBytes(current()), fileName, 'text/markdown');
      }
    },
    after() {
      ready = true;
      if (destroyed) {
        editor.destroy();
        return;
      }
      if (locked) editor.disabled();
    },
  });

  if (!locked) {
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = '保存';
    save.addEventListener('click', () => {
      downloadBytes(markdownBytes(current()), fileName, 'text/markdown');
    });
    chrome.toolbar.appendChild(save);
  }

  chrome.setStatus(locked ? '只读' : mode === 'ir' ? '即时渲染' : '所见即所得');
  return {
    destroy() {
      destroyed = true;
      if (ready) editor.destroy();
      chrome.destroy();
    },
    save: async () => markdownBytes(current()),
  };
}

function markdownBytes(markdown: string): ArrayBuffer {
  return new TextEncoder().encode(markdown).buffer as ArrayBuffer;
}
