/** Keys the upstream Simplified Chinese pack left as null. */
export const DOCX_I18N_ZH_CN_PATCH: Record<string, unknown> = {
  table: {
    selectTable: '选择整表',
    selectRow: '选择行',
    selectColumn: '选择列',
    insertRowAbove: '上方插入行',
    insertRowBelow: '下方插入行',
    insertColumnLeft: '左侧插入列',
    insertColumnRight: '右侧插入列',
    distributeColumns: '平均分布各列',
    properties: '表格属性',
  },
  contextMenu: {
    selectTable: '选择整表',
  },
};

export function mergeI18n(
  base: Record<string, unknown> | null | undefined,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const target: Record<string, unknown> = { ...(base ?? {}) };
  for (const [key, value] of Object.entries(patch)) {
    const current = target[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const child = current && typeof current === 'object' ? current as Record<string, unknown> : {};
      target[key] = mergeI18n(child, value as Record<string, unknown>);
    } else if (current == null || current === '') {
      target[key] = value;
    } else if (!(key in target)) {
      target[key] = value;
    }
  }
  return target;
}
