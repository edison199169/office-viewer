import { createApp, defineComponent, h, onBeforeUnmount, onMounted, ref, type Ref } from 'vue';
import { DocxEditor } from '@eigenpal/docx-editor-vue';
import '@eigenpal/docx-editor-vue/styles.css';
import {
  DOCX_I18N_ZH_CN_PATCH,
  applyDocxTableProperties,
  collectDocxOutline,
  createOutlineScrollSpy,
  getDocxTableProperties,
  isDocxCursorInTable,
  mergeI18n,
  runDocxTableCommand,
  type DocxAdapterInstance,
  type DocxAdapterMount,
  type DocxAdapterProps,
  type DocxEditorViewLike,
  type DocxOutlineSpyView,
  type DocxTableCommand,
  type DocxTableProperties,
} from '@ocean-office-viewer/core';

const CHINESE_FONT_STACK = [
  '宋体', '黑体', '微软雅黑', '微软雅黑 Light', '楷体', '仿宋', '仿宋_GB2312',
  '华文宋体', '华文黑体', '华文楷体', '华文仿宋', '华文细黑', '幼圆', '隶书',
  'Times New Roman', 'Arial', 'Calibri', 'Cambria', 'Courier New', 'Consolas',
];

interface EditorApi {
  save?: () => Promise<Blob | ArrayBuffer | undefined | null>;
  scrollToPosition?: (pos: number) => void;
}

export const mountDocxAdapter: DocxAdapterMount = (container, props): DocxAdapterInstance => {
  const host = document.createElement('div');
  host.style.width = '100%';
  host.style.height = '100%';
  container.appendChild(host);
  const editorRef: Ref<EditorApi | null> = ref(null);
  let viewRef: DocxEditorViewLike | null = null;
  let outlineSpy: { update: (headings: { level: number; text: string; pos: number }[]) => void; destroy: () => void } | null = null;

  const reportTable = () => {
    const inTable = isDocxCursorInTable(viewRef);
    props.onTableContextChange?.({
      inTable,
      properties: inTable ? getDocxTableProperties(viewRef) : null,
    });
  };
  const reportOutline = () => {
    if (!viewRef) return;
    const headings = collectDocxOutline(viewRef.state.doc);
    props.onOutlineChange?.(headings);
    outlineSpy?.update(headings);
  };

  const app = createApp(defineComponent({
    setup() {
      const i18n = ref<Record<string, unknown> | undefined>(undefined);
      onMounted(() => {
        void import('@eigenpal/docx-editor-i18n/zh-CN')
          .then((mod) => {
            i18n.value = mergeI18n(mod.default as Record<string, unknown>, DOCX_I18N_ZH_CN_PATCH);
          })
          .catch(() => undefined);
      });
      onBeforeUnmount(() => {
        outlineSpy?.destroy();
      });
      return () => h(DocxEditor, {
        ref: editorRef,
        class: 'office-viewer-docx__editor',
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
        showOutlineButton: props.showOutlineButton ?? false,
        commentsSidebarOpen: props.commentsSidebarOpen ?? false,
        i18n: i18n.value,
        fontFamilies: CHINESE_FONT_STACK,
        onEditorViewReady: (ready: unknown) => {
          viewRef = (ready ?? null) as DocxEditorViewLike | null;
          outlineSpy?.destroy();
          outlineSpy = createOutlineScrollSpy({
            view: (ready ?? {}) as DocxOutlineSpyView,
            root: host,
            headings: [],
            onActive: (pos) => props.onOutlineActiveChange?.(pos),
          });
          reportTable();
          reportOutline();
          window.setTimeout(reportOutline, 300);
          window.setTimeout(reportOutline, 1200);
        },
        onSelectionChange: () => {
          reportTable();
          reportOutline();
        },
        onChange: props.onChange,
        onSave: props.onSave,
      } as DocxAdapterProps & Record<string, unknown>);
    },
  }));
  app.mount(host);

  return {
    save: async () => {
      const saved = await editorRef.value?.save?.();
      if (!saved) return undefined;
      if (saved instanceof ArrayBuffer) return saved;
      if (saved instanceof Blob) return saved.arrayBuffer();
      return undefined;
    },
    runTableCommand: (command: DocxTableCommand) => runDocxTableCommand(viewRef, command),
    applyTableProperties: (properties: DocxTableProperties) => {
      const applied = applyDocxTableProperties(viewRef, properties);
      reportTable();
      return applied;
    },
    gotoHeading: (pos: number) => editorRef.value?.scrollToPosition?.(pos),
    destroy: () => {
      outlineSpy?.destroy();
      app.unmount();
      host.remove();
    },
  };
};
