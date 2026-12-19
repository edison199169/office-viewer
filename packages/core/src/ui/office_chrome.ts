export interface OfficeChromeParts {
  root: HTMLElement;
  toolbar: HTMLElement;
  body: HTMLElement;
  outline: HTMLElement;
  main: HTMLElement;
  status: HTMLElement;
  setOutlineVisible: (visible: boolean) => void;
  setStatus: (text: string) => void;
  destroy: () => void;
}

let chromeCssInjected = false;

const CHROME_CSS = `
.ov-shell{display:flex;flex-direction:column;height:100%;min-height:0;background:#f7f8fa;color:#1f2328;font:13px/1.4 "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
.ov-shell__toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:36px;padding:4px 10px;background:#fff;border-bottom:1px solid #e5e7eb}
.ov-shell__toolbar button,.ov-shell__toolbar select{height:26px;border:1px solid #d0d7de;background:#fff;border-radius:4px;padding:0 8px;cursor:pointer}
.ov-shell__toolbar button:hover{background:#f3f4f6}
.ov-shell__body{flex:1;display:flex;min-height:0}
.ov-shell__outline{width:220px;flex:none;overflow:auto;background:#fbfbfc;border-right:1px solid #e5e7eb;padding:8px 0}
.ov-shell__outline[hidden]{display:none}
.ov-shell__outline button{display:block;width:100%;text-align:left;border:0;background:transparent;padding:4px 12px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ov-shell__outline button.active{background:#e8f1ff;color:#0b57d0}
.ov-shell__main{flex:1;min-width:0;min-height:0;position:relative;overflow:auto;background:#fff}
.ov-shell__status{min-height:24px;padding:2px 10px;border-top:1px solid #e5e7eb;background:#f6f8fa;color:#57606a;font-size:12px}
.ov-shell .ov-note{margin:12px;padding:10px 12px;background:#fff8e6;border:1px solid #f0d48a;border-radius:6px;color:#6a5300}
.ov-shell table.ov-grid{border-collapse:collapse;width:100%;font-size:12px}
.ov-shell table.ov-grid th,.ov-shell table.ov-grid td{border:1px solid #e5e7eb;padding:4px 8px;vertical-align:top}
.ov-shell table.ov-grid th{background:#f6f8fa;position:sticky;top:0}
.ov-shell pre.ov-pre{margin:0;padding:12px;white-space:pre-wrap;word-break:break-word}
.ov-shell .ov-stage{height:100%;min-height:360px}
.ov-shell .ov-media{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;height:100%;padding:16px;box-sizing:border-box}
.ov-shell .ov-media img,.ov-shell .ov-media video,.ov-shell .ov-media audio{max-width:100%;max-height:100%}
`;

export function injectChromeStyles(): void {
  if (chromeCssInjected || typeof document === 'undefined') return;
  chromeCssInjected = true;
  const style = document.createElement('style');
  style.dataset.officeViewer = 'chrome';
  style.textContent = CHROME_CSS;
  document.head.appendChild(style);
}

export function createOfficeChrome(container: HTMLElement, title = ''): OfficeChromeParts {
  injectChromeStyles();
  const root = document.createElement('div');
  root.className = 'ov-shell';
  const toolbar = document.createElement('div');
  toolbar.className = 'ov-shell__toolbar';
  if (title) {
    const label = document.createElement('strong');
    label.textContent = title;
    toolbar.appendChild(label);
  }
  const body = document.createElement('div');
  body.className = 'ov-shell__body';
  const outline = document.createElement('aside');
  outline.className = 'ov-shell__outline';
  outline.hidden = true;
  const main = document.createElement('div');
  main.className = 'ov-shell__main';
  const status = document.createElement('div');
  status.className = 'ov-shell__status';
  body.append(outline, main);
  root.append(toolbar, body, status);
  container.appendChild(root);
  return {
    root,
    toolbar,
    body,
    outline,
    main,
    status,
    setOutlineVisible(visible: boolean) {
      outline.hidden = !visible;
    },
    setStatus(text: string) {
      status.textContent = text;
    },
    destroy() {
      root.remove();
    },
  };
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') node.className = value;
    else node.setAttribute(key, value);
  }
  if (text != null) node.textContent = text;
  return node;
}

export function downloadBytes(data: ArrayBuffer | Blob, fileName: string, mime = 'application/octet-stream'): void {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function decodeText(bytes: ArrayBuffer): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export function fillOutline(
  outline: HTMLElement,
  items: { level: number; text: string; pos: number }[],
  onPick: (pos: number) => void,
  activePos?: number,
): void {
  outline.replaceChildren();
  for (const item of items) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.text;
    button.style.paddingLeft = `${8 + (item.level - 1) * 14}px`;
    if (activePos != null && activePos === item.pos) button.classList.add('active');
    button.addEventListener('click', () => onPick(item.pos));
    outline.appendChild(button);
  }
}
