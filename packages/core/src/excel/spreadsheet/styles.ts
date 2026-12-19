import sheetCss from './index.less?inline';

let injected = false;

/** Inject the engine stylesheet once. Hosts do not need to import a CSS file. */
export function injectSpreadsheetStyles(): void {
  if (injected || typeof document === 'undefined') return;
  const existing = document.querySelector('style[data-office-viewer="spreadsheet"]');
  if (existing) {
    injected = true;
    return;
  }
  injected = true;
  const style = document.createElement('style');
  style.dataset.officeViewer = 'spreadsheet';
  style.textContent = sheetCss;
  document.head.appendChild(style);
}

export function spreadsheetStyleText(): string {
  return sheetCss;
}
