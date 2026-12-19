import type { RendererHandle, RendererOptions, RenderPayload, ViewerPlugin } from '@ocean-office-viewer/core';

export const jsonPlugin: ViewerPlugin = {
  type: 'json',
  label: 'JSON',
  extensions: ['.json'],
  editable: true,
  create: async (payload, options) => mountText(payload, options, 'application/json', true),
};

async function mountText(
  payload: RenderPayload,
  options: RendererOptions,
  mime: string,
  pretty: boolean,
): Promise<RendererHandle> {
  const fileName = payload.fileName || 'file.txt';
  const readOnly = options.readOnly ?? payload.readOnly ?? true;
  let text = new TextDecoder().decode(payload.bytes ?? new ArrayBuffer(0));
  if (pretty) {
    try { text = JSON.stringify(JSON.parse(text), null, 2); } catch { /* keep raw */ }
  }
  const host = document.createElement('div');
  host.style.cssText = 'height:100%;display:flex;flex-direction:column;min-height:320px';
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:8px;padding:6px 10px;border-bottom:1px solid #e5e7eb';
  const editor = document.createElement('textarea');
  editor.value = text;
  editor.readOnly = readOnly;
  editor.style.cssText = 'flex:1;border:0;resize:none;padding:12px;font:13px/1.5 ui-monospace,Consolas,monospace';
  editor.addEventListener('input', () => { text = editor.value; });
  if (!readOnly) {
    const save = document.createElement('button');
    save.type = 'button';
    save.textContent = '保存';
    save.addEventListener('click', () => download(text, fileName, mime));
    bar.appendChild(save);
  }
  host.append(bar, editor);
  options.container.appendChild(host);
  return {
    destroy: () => host.remove(),
    save: async () => new TextEncoder().encode(text).buffer as ArrayBuffer,
  };
}

function download(text: string, fileName: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export { mountText };
