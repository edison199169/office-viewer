import React, { useEffect, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DocxEditor } from '@eigenpal/docx-editor-react';
import '@eigenpal/docx-editor-react/styles.css';
import {
    DOCX_I18N_ZH_CN_PATCH,
    applyDocxTableProperties,
    collectDocxOutline,
    createOutlineScrollSpy,
    getDocxTableProperties,
    isDocxCursorInTable,
    mergeI18n,
    openDocxTablePropertiesDialog,
    runDocxTableCommand,
    type DocxEditorViewLike,
    type DocxOutlineSpyView,
    type DocxTableCommand,
    type DocxTableProperties
} from '@ocean-office-viewer/core';
import type { DocxAdapterInstance, DocxAdapterMount, DocxAdapterProps } from '@ocean-office-viewer/core';

/**
 * Chinese font stack — matches WPS / Word for Windows defaults.
 */
const CHINESE_FONT_STACK: ReadonlyArray<string> = [
  '宋体',
  '黑体',
  '微软雅黑',
  '微软雅黑 Light',
  '楷体',
  '仿宋',
  '仿宋_GB2312',
  '华文宋体',
  '华文黑体',
  '华文楷体',
  '华文仿宋',
  '华文细黑',
  '幼圆',
  '隶书',
  'Times New Roman',
  'Arial',
  'Calibri',
  'Cambria',
  'Courier New',
  'Consolas'
];

/**
 * Mounts the React DOCX editor adapter into a plain DOM container.
 *
 * UI is localized to Simplified Chinese and ships a WPS-like Chinese font list.
 */
export const mountDocxAdapter: DocxAdapterMount = (
  container: HTMLElement,
  props: DocxAdapterProps
): DocxAdapterInstance => {
  const host = document.createElement('div');
  host.style.width = '100%';
  host.style.height = '100%';
  container.appendChild(host);

  let root: Root | null = null;
  let editorRef: { save?: () => Promise<ArrayBuffer | undefined> } | null = null;
  /** 当前 PM 视图（表格命令需要它） */
  let viewRef: DocxEditorViewLike | null = null;
  /** 正文滚动 → 当前标题 → 左栏高亮 */
  let outlineSpy: ReturnType<typeof createOutlineScrollSpy> | null = null;

  /** 把当前表格上下文（是否在表格里 + 表格属性）报给 core，由它控制表格工具条 */
  const reportTableContext = () => {
    const inTable = isDocxCursorInTable(viewRef);
    props.onTableContextChange?.({
      inTable,
      properties: inTable ? getDocxTableProperties(viewRef) : null
    });
  };

  /** 把标题层级报给 core，由它渲染左侧大纲 */
  const reportOutline = () => {
    if (!viewRef) return;
    const headings = collectDocxOutline(viewRef.state.doc);
    props.onOutlineChange?.(headings);
    outlineSpy?.update(headings);
  };

  /** 起一个滚动联动器，报告正文当前所在的标题 */
  const setupOutlineSpy = (view: unknown): void => {
    outlineSpy?.destroy();
    outlineSpy = createOutlineScrollSpy({
      view: (view ?? {}) as DocxOutlineSpyView,
      root: host,
      headings: [],
      onActive: (pos) => props.onOutlineActiveChange?.(pos)
    });
  };

  const Wrapper = (): React.ReactElement => {
    const [i18n, setI18n] = useState<unknown>(undefined);
    useEffect(() => {
      let cancelled = false;
      import('@eigenpal/docx-editor-i18n/zh-CN')
        .then((m) => {
          if (cancelled) return;
          // 补上上游中文包缺失的条目（如「选择整表」）
          setI18n(mergeI18n(m.default as Record<string, unknown>, DOCX_I18N_ZH_CN_PATCH));
        })
        .catch(() => { /* fall back to English */ });
      return () => { cancelled = true; };
    }, []);

    return React.createElement(DocxEditor as unknown as React.ComponentType<Record<string, unknown>>, {
      ref: (instance: unknown) => {
        editorRef = instance as { save?: () => Promise<ArrayBuffer | undefined> } | null;
      },
      className: 'office-viewer-docx__editor',
      documentBuffer: props.documentBuffer,
      documentName: props.documentName,
      documentNameEditable: props.documentNameEditable ?? false,
      readOnly: props.readOnly ?? true,
      mode: props.mode ?? 'viewing',
      colorMode: props.colorMode ?? 'light',
      showFileOpen: props.showFileOpen ?? false,
      showHelpMenu: props.showHelpMenu ?? false,
      showMenuBar: props.showMenuBar ?? true,
      showToolbar: props.showToolbar ?? true,
      showRuler: props.showRuler ?? true,
      showZoomControl: props.showZoomControl ?? true,
      showOutline: props.showOutline ?? false,
      // 大纲由 viewer 外壳自绘左栏承担，编辑器自带的浮动大纲按钮不再需要
      showOutlineButton: props.showOutlineButton ?? false,
      commentsSidebarOpen: props.commentsSidebarOpen ?? false,
      i18n,
      fontFamilies: CHINESE_FONT_STACK,
      onEditorViewReady: (ready: unknown) => {
        viewRef = (ready ?? null) as DocxEditorViewLike | null;
        setupOutlineSpy(ready);
        reportTableContext();
        reportOutline();
        setTimeout(reportOutline, 300);
        setTimeout(reportOutline, 1200);
        setTimeout(reportOutline, 2500);
      },
      onSelectionChange: () => {
        reportTableContext();
        reportOutline();
      },
      onChange: props.onChange,
      onSave: props.onSave
    });
  };

  root = createRoot(host);
  root.render(React.createElement(Wrapper));

  return {
    save: async () => editorRef?.save?.(),
    runTableCommand: (command: DocxTableCommand) => runDocxTableCommand(viewRef, command),
    applyTableProperties: (properties: DocxTableProperties) => {
      const applied = applyDocxTableProperties(viewRef, properties);
      reportTableContext();
      return applied;
    },
    gotoHeading: (pos: number) => {
      const editor = editorRef as { scrollToPosition?: (p: number) => void } | null;
      editor?.scrollToPosition?.(pos);
    },
    destroy: () => {
      outlineSpy?.destroy();
      outlineSpy = null;
      root?.unmount();
      root = null;
      host.remove();
    }
  };
};
