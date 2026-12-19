<script setup lang="ts">
import { computed } from 'vue';
import { getTypeLabel } from '@ocean-office-viewer/core';
import type { OutlineMode, PreviewSource, PreviewTypeLike, ThemeName, ViewerPlugin, ViewerTypeOptions } from '@ocean-office-viewer/core';
import { useOfficeViewer } from './useOfficeViewer';

const props = withDefaults(defineProps<{
  source?: PreviewSource;
  fileName?: string;
  type?: PreviewTypeLike;
  readOnly?: boolean;
  zoom?: number;
  theme?: ThemeName;
  outlineMode?: OutlineMode;
  typeOptions?: ViewerTypeOptions;
  plugins?: ViewerPlugin[];
  showToolbar?: boolean;
}>(), {
  readOnly: true,
  showToolbar: true,
});

const emit = defineEmits<{
  ready: [];
  error: [error: Error];
  pageChange: [payload: { index: number; total: number }];
}>();

const { containerRef, loading, error, resolvedType } = useOfficeViewer({
  get source() { return props.source; },
  get fileName() { return props.fileName; },
  get type() { return props.type; },
  get readOnly() { return props.readOnly; },
  get zoom() { return props.zoom; },
  get theme() { return props.theme; },
  get outlineMode() { return props.outlineMode; },
  get typeOptions() { return props.typeOptions; },
  get plugins() { return props.plugins; },
  onReady: () => emit('ready'),
  onError: (error) => emit('error', error),
  onPageChange: (payload) => emit('pageChange', payload),
});

const typeLabel = computed(() => (
  resolvedType.value && resolvedType.value !== 'unknown'
    ? getTypeLabel(resolvedType.value)
    : ''
));
</script>

<template>
  <div class="office-viewer">
    <div v-if="showToolbar" class="office-viewer__toolbar">
      <span class="office-viewer__title">{{ fileName || 'Document' }}</span>
      <span class="office-viewer__type">{{ typeLabel }}</span>
    </div>
    <div ref="containerRef" class="office-viewer__content" />
    <div v-if="loading" class="office-viewer__overlay">Loading...</div>
    <div v-else-if="error" class="office-viewer__overlay office-viewer__overlay--error">
      {{ error.message }}
    </div>
  </div>
</template>
