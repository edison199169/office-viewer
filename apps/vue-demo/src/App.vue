<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { OfficeViewer } from '@ocean-office-viewer/vue';
import type { PreviewSource, ViewerPlugin, ViewerTypeOptions } from '@ocean-office-viewer/core';
import { configTextPlugin, jsonPlugin } from '@ocean-office-viewer/core-plugins';

const url = ref('/samples/sample.docx');
const source = ref<PreviewSource | null>(null);
const fileName = ref('sample.docx');
const loading = ref(false);
const editable = ref(false);
const error = ref('');
const ready = ref(false);
const page = ref<{ index: number; total: number } | null>(null);
const typeOptionsText = ref('');
const typeOptions = ref<ViewerTypeOptions>({});
const configError = ref('');
const usePlugins = ref(false);
const XMIND_BACKGROUND_EVENT = 'office-viewer:xmind-background';
const XMIND_BACKGROUND_PRESETS = [
  { label: '白色', value: '#ffffff' },
  { label: '浅灰', value: '#f3f4f6' },
  { label: '深色', value: '#1f2328' },
];
const xmindBackground = ref('#ffffff');
const customXmindBackground = computed(() => (
  XMIND_BACKGROUND_PRESETS.some((preset) => preset.value === xmindBackground.value)
    ? ''
    : xmindBackground.value
));
const plugins = computed<ViewerPlugin[]>(() => (usePlugins.value ? [jsonPlugin, configTextPlugin] : []));

function rememberXmindBackground(color: string): void {
  const bag = typeOptions.value;
  if (bag.xmind?.background === color) return;
  bag.xmind = { ...bag.xmind, background: color };
}

function onXmindBackgroundChange(event: Event): void {
  const color = (event.target as HTMLSelectElement).value;
  xmindBackground.value = color;
  rememberXmindBackground(color);
  window.dispatchEvent(new CustomEvent(XMIND_BACKGROUND_EVENT, { detail: color }));
}

function onXmindBackgroundEvent(event: Event): void {
  const color = (event as CustomEvent<string>).detail;
  if (typeof color !== 'string' || !color || color === xmindBackground.value) return;
  xmindBackground.value = color;
  rememberXmindBackground(color);
}

function applyTypeOptions(): void {
  const text = typeOptionsText.value.trim();
  if (!text) {
    typeOptions.value = {};
    xmindBackground.value = '#ffffff';
    configError.value = '';
    return;
  }
  try {
    const parsed = JSON.parse(text) as ViewerTypeOptions;
    typeOptions.value = parsed;
    const fromOptions = parsed.xmind?.background;
    xmindBackground.value = typeof fromOptions === 'string' && fromOptions.trim() ? fromOptions.trim() : '#ffffff';
    configError.value = '';
  } catch (reason) {
    configError.value = '类型配置 JSON 解析失败：' + (reason instanceof Error ? reason.message : String(reason));
  }
}

function opensInEditor(name: string): boolean {
  return /\.(md|markdown|xmind)$/i.test(name.split(/[?#]/)[0] ?? name);
}

async function load(target?: string): Promise<void> {
  const next = target ?? url.value;
  if (!next) return;
  loading.value = true;
  error.value = '';
  ready.value = false;
  page.value = null;
  try {
    fileName.value = next.split('/').pop() || 'document';
    if (opensInEditor(fileName.value)) editable.value = true;
    source.value = next;
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : String(reason);
  } finally {
    loading.value = false;
  }
}

async function onFile(event: Event): Promise<void> {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  loading.value = true;
  error.value = '';
  ready.value = false;
  try {
    fileName.value = file.name;
    if (opensInEditor(file.name)) editable.value = true;
    source.value = await file.arrayBuffer();
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : String(reason);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  window.addEventListener(XMIND_BACKGROUND_EVENT, onXmindBackgroundEvent);
  const requested = new URLSearchParams(window.location.search).get('doc');
  const target = requested ? '/samples/' + requested : undefined;
  if (target) url.value = target;
  void load(target);
});

onBeforeUnmount(() => {
  window.removeEventListener(XMIND_BACKGROUND_EVENT, onXmindBackgroundEvent);
});
</script>

<template>
  <div class="demo">
    <header class="demo__header">
      <h1>Office Viewer — Vue Demo</h1>
      <p class="demo__hint">选择本地文件或输入 URL，组件会识别格式并渲染。</p>
    </header>
    <section class="demo__controls">
      <label class="demo__field">
        <span>File URL</span>
        <input v-model="url" type="text" placeholder="/samples/sample.docx" @keyup.enter="load()" />
      </label>
      <label class="demo__field demo__field--file">
        <span>Local file</span>
        <input type="file" @change="onFile" />
      </label>
      <button class="demo__btn" :disabled="loading" @click="load()">{{ loading ? 'Loading...' : 'Load' }}</button>
      <label class="demo__field demo__field--switch">
        <span>Edit mode</span>
        <input v-model="editable" type="checkbox" />
      </label>
      <label class="demo__field">
        <span>XMind background</span>
        <select aria-label="XMind background" :value="xmindBackground" @change="onXmindBackgroundChange">
          <option v-for="preset in XMIND_BACKGROUND_PRESETS" :key="preset.value" :value="preset.value">{{ preset.label }}</option>
          <option v-if="customXmindBackground" :value="customXmindBackground">{{ customXmindBackground }}</option>
        </select>
      </label>
      <label class="demo__field demo__field--switch">
        <span>Plugins (JSON / config)</span>
        <input v-model="usePlugins" type="checkbox" />
      </label>
      <label class="demo__field demo__field--wide">
        <span>typeOptions (JSON, click Apply)</span>
        <textarea v-model="typeOptionsText" rows="3" placeholder='{ "xmind": { "background": "#ffffff" }, "pdf": { "showThumbnails": false } }' />
      </label>
      <button class="demo__btn demo__btn--ghost" @click="applyTypeOptions">Apply</button>
      <span v-if="configError" class="demo__error">{{ configError }}</span>
      <span v-if="error" class="demo__error">{{ error }}</span>
    </section>
    <section class="demo__stage">
      <OfficeViewer
        v-if="source"
        :source="source"
        :file-name="fileName"
        :read-only="!editable"
        :type-options="typeOptions"
        :plugins="plugins"
        @ready="ready = true"
        @error="error = $event.message"
        @page-change="page = $event"
      />
      <p v-else class="demo__placeholder">No document loaded</p>
    </section>
    <footer class="demo__footer">
      <span v-if="ready">Rendered</span>
      <span v-if="page"> Page {{ page.index + 1 }} / {{ page.total }}</span>
    </footer>
  </div>
</template>
