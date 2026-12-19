import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'index.js',
      cssFileName: 'react',
    },
    rollupOptions: {
      external: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'react-dom/client',
        '@ocean-office-viewer/core',
      ],
      output: {
        assetFileNames: (info) => (info.names?.some((name) => name.endsWith('.css')) ? 'react.css' : 'assets/[name][extname]'),
      },
    },
    emptyOutDir: true,
  },
});
