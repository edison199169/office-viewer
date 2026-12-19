import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: { host: '127.0.0.1', port: 5180, strictPort: false },
  preview: { host: '127.0.0.1', port: 4173 },
  optimizeDeps: {
    exclude: ['@ocean-office-viewer/core', '@ocean-office-viewer/vue', '@ocean-office-viewer/core-plugins'],
    include: ['jszip', '@cweijan/exceljs'],
  },
});
