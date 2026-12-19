import React from 'react';
import { getTypeLabel } from '@ocean-office-viewer/core';
import type { PreviewSource, PreviewTypeLike, ViewerPlugin, ViewerTypeOptions } from '@ocean-office-viewer/core';
import { useOfficeViewer } from './useOfficeViewer';

export interface OfficeViewerProps {
  /** Document to preview: a URL, ArrayBuffer, Uint8Array or Blob. */
  source?: PreviewSource;
  /** Display name; also used to infer the document type. */
  fileName?: string;
  /** Force a document category instead of inferring it. */
  type?: PreviewTypeLike;
  /** Render read-only. */
  readOnly?: boolean;
  /** Initial zoom factor. */
  zoom?: number;
  /** Theme hint for renderers that support it. */
  theme?: 'light' | 'dark';
  /**
   * Word 文档大纲形态：`custom`（默认，viewer 自绘左侧栏）/ `builtin`（编辑器自带的浮动大纲）。
   */
  outlineMode?: 'custom' | 'builtin';
  /**
   * 每种文档类型的附加配置，形状为「类型 → 该类型的配置」：
   * `{ video: { autoplay: true }, pdf: { showThumbnails: false } }`。
   * 未配置的类型走渲染器自身的默认值。
   */
  typeOptions?: ViewerTypeOptions;
  /**
   * 插件：注册自定义类型预览；不传插件时全部内置类型都能预览。
   */
  plugins?: ViewerPlugin[];
  /** Hide the built-in toolbar. */
  showToolbar?: boolean;
  /** Fired once the document has rendered. */
  onReady?: () => void;
  /** Fired when rendering fails. */
  onError?: (error: Error) => void;
  /** Fired when the current page/slide/sheet changes. */
  onPageChange?: (payload: { index: number; total: number }) => void;
}

export function OfficeViewer(props: OfficeViewerProps): React.ReactElement {
  const {
    source,
    fileName,
    type,
    readOnly = true,
    zoom,
    theme,
    outlineMode,
    typeOptions,
    plugins,
    showToolbar = true,
    onReady,
    onError,
    onPageChange
  } = props;

  const { containerRef, loading, error, resolvedType } = useOfficeViewer({
    source,
    fileName,
    type,
    readOnly,
    zoom,
    theme,
    outlineMode,
    typeOptions,
    plugins,
    onReady,
    onError,
    onPageChange
  });

  const typeLabel =
    resolvedType && resolvedType !== 'unknown' ? getTypeLabel(resolvedType) : '';

  return (
    <div className="office-viewer">
      {showToolbar && (
        <div className="office-viewer__toolbar">
          <span className="office-viewer__title">{fileName || 'Document'}</span>
          <span className="office-viewer__type">{typeLabel}</span>
        </div>
      )}
      <div ref={containerRef} className="office-viewer__content" />
      {loading && <div className="office-viewer__overlay">Loading...</div>}
      {!loading && error && (
        <div className="office-viewer__overlay office-viewer__overlay--error">
          {error.message}
        </div>
      )}
    </div>
  );
}

export default OfficeViewer;
