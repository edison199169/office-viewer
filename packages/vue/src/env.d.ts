/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

declare module '*.css';
declare module '@eigenpal/docx-editor-vue/styles.css';
declare module '@eigenpal/docx-editor-i18n/zh-CN' {
  const messages: Record<string, unknown>;
  export default messages;
}
