import type { DocxTableProperties } from '../types';

export interface TableDialogResult {
  properties: DocxTableProperties;
}

/** Table-properties dialog mounted in the viewer shell, beside the editable toolbar. */
export function openDocxTablePropertiesDialog(
  anchor: HTMLElement,
  current: DocxTableProperties | null,
  onApply: (properties: DocxTableProperties) => void,
): void {
  const existing = document.querySelector('.ov-table-dialog');
  existing?.remove();
  const dialog = document.createElement('form');
  dialog.className = 'ov-table-dialog';
  dialog.style.cssText = 'position:absolute;z-index:40;right:12px;top:48px;width:260px;padding:12px;background:#fff;border:1px solid #d0d7de;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.12)';
  dialog.innerHTML = `
    <strong>表格属性</strong>
    <label style="display:block;margin-top:8px">宽度类型
      <select name="widthType" style="width:100%">
        <option value="auto">自动</option>
        <option value="dxa">固定</option>
        <option value="pct">百分比</option>
      </select>
    </label>
    <label style="display:block;margin-top:8px">宽度
      <input name="width" type="number" min="0" step="1" style="width:100%" />
    </label>
    <label style="display:block;margin-top:8px">对齐
      <select name="alignment" style="width:100%">
        <option value="left">左对齐</option>
        <option value="center">居中</option>
        <option value="right">右对齐</option>
      </select>
    </label>
    <div style="display:flex;gap:8px;margin-top:12px;justify-content:flex-end">
      <button type="button" data-act="cancel">取消</button>
      <button type="submit">确定</button>
    </div>
  `;
  const widthType = dialog.querySelector('select[name="widthType"]') as HTMLSelectElement;
  const width = dialog.querySelector('input[name="width"]') as HTMLInputElement;
  const alignment = dialog.querySelector('select[name="alignment"]') as HTMLSelectElement;
  widthType.value = current?.widthType ?? 'auto';
  width.value = current?.width != null ? String(current.width) : '';
  alignment.value = current?.alignment ?? 'left';
  dialog.addEventListener('submit', (event) => {
    event.preventDefault();
    onApply({
      widthType: widthType.value as DocxTableProperties['widthType'],
      width: width.value === '' ? undefined : Number(width.value),
      alignment: alignment.value as DocxTableProperties['alignment'],
    });
    dialog.remove();
  });
  dialog.querySelector('[data-act="cancel"]')?.addEventListener('click', () => dialog.remove());
  const host = anchor.closest('.ov-shell') ?? anchor;
  if (getComputedStyle(host).position === 'static') (host as HTMLElement).style.position = 'relative';
  host.appendChild(dialog);
}
