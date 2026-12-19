import type {
  DocxDocLike,
  DocxEditorViewLike,
  DocxNodeLike,
  DocxResolvedPos,
  DocxSelectionLike,
  DocxTableCommand,
  DocxTableProperties,
} from '../types';

interface TableHit {
  node: DocxNodeLike;
  pos: number;
  depth: number;
}

let rememberedCellSelection: {
  create?: (doc: DocxDocLike, anchor: number, head: number) => DocxSelectionLike;
} | null = null;

export function isDocxCursorInTable(view: DocxEditorViewLike | null | undefined): boolean {
  return Boolean(findTable(view));
}

export function getDocxTableProperties(view: DocxEditorViewLike | null | undefined): DocxTableProperties | null {
  const hit = findTable(view);
  if (!hit) return null;
  const attrs = hit.node.attrs ?? {};
  const width = typeof attrs.width === 'number' ? attrs.width : undefined;
  const widthType = attrs.widthType === 'pct' || attrs.widthType === 'dxa' || attrs.widthType === 'auto'
    ? attrs.widthType
    : 'auto';
  const alignment = attrs.align === 'center' || attrs.align === 'right' || attrs.align === 'left'
    ? attrs.align
    : 'left';
  return { widthType, width, alignment };
}

export function runDocxTableCommand(view: DocxEditorViewLike | null | undefined, command: DocxTableCommand): boolean {
  const hit = findTable(view);
  if (!view || !hit) return false;
  rememberSelection(view);
  if (command === 'selectTable') return selectSpan(view, hit, 'table');
  if (command === 'selectRow') return selectSpan(view, hit, 'row');
  if (command === 'selectColumn') return selectSpan(view, hit, 'column');
  if (command === 'insertRowAbove' || command === 'insertRowBelow') return insertRow(view, hit, command === 'insertRowBelow');
  if (command === 'insertColumnLeft' || command === 'insertColumnRight') return insertColumn(view, hit, command === 'insertColumnRight');
  if (command === 'distributeColumns') return distribute(view, hit);
  return false;
}

export function applyDocxTableProperties(
  view: DocxEditorViewLike | null | undefined,
  properties: DocxTableProperties,
): boolean {
  const hit = findTable(view);
  if (!view || !hit) return false;
  const attrs = { ...(hit.node.attrs ?? {}) };
  if (properties.alignment) attrs.align = properties.alignment;
  if (properties.widthType) attrs.widthType = properties.widthType;
  if (properties.widthType === 'auto') {
    delete attrs.width;
  } else if (typeof properties.width === 'number') {
    attrs.width = properties.width;
    scaleColumnWidths(attrs, properties.width);
  }
  const tr = view.state.tr.setNodeMarkup(hit.pos, null, attrs);
  view.dispatch(tr);
  return true;
}

function rememberSelection(view: DocxEditorViewLike): void {
  const selection = view.state.selection;
  if (selection?.$anchorCell) {
    rememberedCellSelection = selection.constructor as NonNullable<typeof rememberedCellSelection>;
  }
}

function findTable(view: DocxEditorViewLike | null | undefined): TableHit | null {
  const resolved = view?.state.selection.$from ?? view?.state.selection.$anchorCell;
  if (!view || !resolved) return null;
  for (let depth = resolved.depth; depth > 0; depth -= 1) {
    const node = resolved.node(depth);
    const role = node.type.spec?.tableRole;
    if (role === 'table' || node.type.name === 'table') {
      return { node, pos: resolved.before(depth), depth };
    }
  }
  return null;
}

function findRow(resolved: DocxResolvedPos): { node: DocxNodeLike; pos: number; index: number } | null {
  for (let depth = resolved.depth; depth > 0; depth -= 1) {
    const node = resolved.node(depth);
    if (node.type.spec?.tableRole === 'row' || node.type.name === 'table_row' || node.type.name === 'tableRow') {
      return { node, pos: resolved.before(depth), index: resolved.index(depth) };
    }
  }
  return null;
}

function selectSpan(view: DocxEditorViewLike, hit: TableHit, kind: 'table' | 'row' | 'column'): boolean {
  const ctor = rememberedCellSelection;
  if (!ctor?.create) return false;
  const resolved = view.state.selection.$from ?? view.state.selection.$anchorCell;
  if (!resolved) return false;
  const cells = cellPositions(hit);
  if (cells.length === 0) return false;
  let anchor = cells[0];
  let head = cells[cells.length - 1];
  if (kind === 'row') {
    const row = findRow(resolved);
    const same = cells.filter((pos) => row && pos >= row.pos && pos < row.pos + row.node.nodeSize);
    if (same.length > 0) {
      anchor = same[0];
      head = same[same.length - 1];
    }
  }
  if (kind === 'column') {
    const col = columnIndex(hit, resolved);
    const same = cellsAtColumn(hit, col);
    if (same.length > 0) {
      anchor = same[0];
      head = same[same.length - 1];
    }
  }
  const selection = ctor.create(view.state.doc, anchor + 1, head + 1) as DocxEditorViewLike['state']['selection'];
  view.dispatch(view.state.tr.setSelection(selection));
  return true;
}

function cellPositions(hit: TableHit): number[] {
  const positions: number[] = [];
  let offset = hit.pos + 1;
  hit.node.forEach((row) => {
    let cellOffset = offset + 1;
    row.forEach((cell) => {
      positions.push(cellOffset - 1);
      cellOffset += cell.nodeSize;
    });
    offset += row.nodeSize;
  });
  return positions;
}

function columnIndex(hit: TableHit, resolved: DocxResolvedPos): number {
  for (let depth = resolved.depth; depth > 0; depth -= 1) {
    const node = resolved.node(depth);
    if (node.type.spec?.tableRole === 'cell' || /cell/i.test(node.type.name)) {
      return resolved.index(depth);
    }
  }
  return 0;
}

function cellsAtColumn(hit: TableHit, column: number): number[] {
  const positions: number[] = [];
  let offset = hit.pos + 1;
  hit.node.forEach((row) => {
    let cellOffset = offset + 1;
    let index = 0;
    row.forEach((cell) => {
      if (index === column) positions.push(cellOffset - 1);
      index += 1;
      cellOffset += cell.nodeSize;
    });
    offset += row.nodeSize;
  });
  return positions;
}

function insertRow(view: DocxEditorViewLike, hit: TableHit, below: boolean): boolean {
  const resolved = view.state.selection.$from ?? view.state.selection.$anchorCell;
  if (!resolved) return false;
  const row = findRow(resolved);
  if (!row) return false;
  const clone = row.node.copy(row.node.content ?? null);
  const pos = below ? row.pos + row.node.nodeSize : row.pos;
  view.dispatch(view.state.tr.insert(pos, clone));
  return true;
}

function insertColumn(view: DocxEditorViewLike, hit: TableHit, after: boolean): boolean {
  const resolved = view.state.selection.$from ?? view.state.selection.$anchorCell;
  if (!resolved) return false;
  const column = columnIndex(hit, resolved) + (after ? 1 : 0);
  let tr = view.state.tr;
  const rows: { pos: number; node: DocxNodeLike }[] = [];
  let offset = hit.pos + 1;
  hit.node.forEach((row) => {
    rows.push({ pos: offset, node: row });
    offset += row.nodeSize;
  });
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const row = rows[i];
    if (!row) continue;
    let cellPos = row.pos + 1;
    let index = 0;
    let inserted = false;
    row.node.forEach((cell) => {
      if (!inserted && index === column) {
        tr = tr.insert(cellPos, cell.copy(cell.content ?? null));
        inserted = true;
      }
      index += 1;
      cellPos += cell.nodeSize;
    });
    if (!inserted) {
      const last = row.node.child(Math.max(0, row.node.childCount - 1));
      tr = tr.insert(row.pos + row.node.nodeSize - 1, last.copy(last.content ?? null));
    }
  }
  view.dispatch(tr);
  return true;
}

function distribute(view: DocxEditorViewLike, hit: TableHit): boolean {
  const attrs = { ...(hit.node.attrs ?? {}) };
  const widths = Array.isArray(attrs.columnWidths) ? attrs.columnWidths as number[] : [];
  if (widths.length === 0) return false;
  const each = widths.reduce((sum, value) => sum + value, 0) / widths.length;
  attrs.columnWidths = widths.map(() => each);
  view.dispatch(view.state.tr.setNodeMarkup(hit.pos, null, attrs));
  return true;
}

function scaleColumnWidths(attrs: Record<string, unknown>, width: number): void {
  const widths = Array.isArray(attrs.columnWidths) ? attrs.columnWidths as number[] : null;
  if (!widths || widths.length === 0 || width <= 0) return;
  const total = widths.reduce((sum, value) => sum + value, 0) || 1;
  attrs.columnWidths = widths.map((value) => (value / total) * width);
}
