import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'index.js',
      cssFileName: 'vue',
    },
    rollupOptions: {
      external: ['vue', '@ocean-office-viewer/core'],
      output: {
        assetFileNames: (info) => (info.names?.some((name) => name.endsWith('.css')) ? 'vue.css' : 'assets/[name][extname]'),
      },
    },
    emptyOutDir: true,
  },
});
