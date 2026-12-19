/// <reference types="vite/client" />

declare module '*.css' {
  const css: string;
  export default css;
}

declare module '@eigenpal/docx-editor-react/styles.css';
declare module '@eigenpal/docx-editor-i18n/zh-CN' {
  const messages: Record<string, unknown>;
  export default messages;
}
