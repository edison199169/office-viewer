import { useEffect, useRef, useState } from 'react';
import { detectType, render, setDocxAdapter } from '@ocean-office-viewer/core';
import { mountDocxAdapter } from './docxAdapter';
import type {
  OutlineMode,
  PreviewSource,
  PreviewTypeLike,
  ThemeName,
  ViewerPlugin,
  ViewerTypeOptions,
} from '@ocean-office-viewer/core';

export interface UseOfficeViewerOptions {
  source?: PreviewSource;
  fileName?: string;
  type?: PreviewTypeLike;
  readOnly?: boolean;
  zoom?: number;
  theme?: ThemeName;
  outlineMode?: OutlineMode;
  typeOptions?: ViewerTypeOptions;
  plugins?: ViewerPlugin[];
  onReady?: () => void;
  onError?: (error: Error) => void;
  onPageChange?: (payload: { index: number; total: number }) => void;
}

export function useOfficeViewer(options: UseOfficeViewerOptions) {
  setDocxAdapter(mountDocxAdapter);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const callbacks = useRef(options);
  callbacks.current = options;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [resolvedType, setResolvedType] = useState<PreviewTypeLike | null>(null);

  const {
    source,
    fileName,
    type,
    readOnly,
    zoom,
    theme,
    outlineMode,
    typeOptions,
    plugins,
  } = options;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || source == null || source === '') {
      setResolvedType(null);
      setLoading(false);
      setError(null);
      return undefined;
    }
    let disposed = false;
    let handle: { destroy: () => void } | null = null;
    setLoading(true);
    setError(null);
    const name = fileName || (typeof source === 'string' ? source.split('/').pop() || 'document' : 'document');
    setResolvedType(type || detectType(name, plugins));
    void render(
      { source, fileName: name, readOnly, type },
      {
        container,
        readOnly,
        zoom,
        theme,
        outlineMode,
        typeOptions,
        plugins,
        onPageChange: (payload) => callbacks.current.onPageChange?.(payload),
      },
    ).then((result) => {
      if (disposed) {
        result.destroy();
        return;
      }
      handle = result;
      setResolvedType(result.type);
      setLoading(false);
      callbacks.current.onReady?.();
    }).catch((reason: unknown) => {
      const err = reason instanceof Error ? reason : new Error(String(reason));
      if (disposed) return;
      setError(err);
      setLoading(false);
      callbacks.current.onError?.(err);
    });
    return () => {
      disposed = true;
      handle?.destroy();
    };
  }, [source, fileName, type, readOnly, zoom, theme, outlineMode, typeOptions, plugins]);

  return { containerRef, loading, error, resolvedType };
}
