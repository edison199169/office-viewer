import { onBeforeUnmount, ref, watch } from 'vue';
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
  const containerRef = ref<HTMLDivElement | null>(null);
  const loading = ref(false);
  const error = ref<Error | null>(null);
  const resolvedType = ref<PreviewTypeLike | null>(null);
  let handle: { destroy: () => void } | null = null;
  let token = 0;

  async function open(): Promise<void> {
    const current = ++token;
    handle?.destroy();
    handle = null;
    const container = containerRef.value;
    const source = options.source;
    if (!container || source == null || source === '') {
      resolvedType.value = null;
      loading.value = false;
      error.value = null;
      return;
    }
    loading.value = true;
    error.value = null;
    const name = options.fileName || (typeof source === 'string' ? source.split('/').pop() || 'document' : 'document');
    resolvedType.value = options.type || detectType(name, options.plugins);
    try {
      const result = await render(
        { source, fileName: name, readOnly: options.readOnly, type: options.type },
        {
          container,
          readOnly: options.readOnly,
          zoom: options.zoom,
          theme: options.theme,
          outlineMode: options.outlineMode,
          typeOptions: options.typeOptions,
          plugins: options.plugins,
          onPageChange: (payload) => options.onPageChange?.(payload),
        },
      );
      if (current !== token) {
        result.destroy();
        return;
      }
      handle = result;
      resolvedType.value = result.type;
      loading.value = false;
      options.onReady?.();
    } catch (reason) {
      if (current !== token) return;
      const err = reason instanceof Error ? reason : new Error(String(reason));
      error.value = err;
      loading.value = false;
      options.onError?.(err);
    }
  }

  watch(
    () => [
      options.source,
      options.fileName,
      options.type,
      options.readOnly,
      options.zoom,
      options.theme,
      options.outlineMode,
      options.typeOptions,
      options.plugins,
      containerRef.value,
    ],
    () => { void open(); },
    { immediate: true },
  );

  onBeforeUnmount(() => {
    token += 1;
    handle?.destroy();
  });

  return { containerRef, loading, error, resolvedType };
}
