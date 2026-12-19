import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
        types: resolve(__dirname, 'src/types.ts'),
        loader: resolve(__dirname, 'src/loader.ts'),
        'excel/index': resolve(__dirname, 'src/excel/index.ts'),
        'pptx/index': resolve(__dirname, 'src/pptx/index.ts'),
        'docx/index': resolve(__dirname, 'src/docx/index.ts'),
        'pdf/index': resolve(__dirname, 'src/pdf/index.ts'),
      },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
      cssFileName: 'core',
    },
    rollupOptions: {
      external: (id) => {
        if (id.startsWith('\0') || id.startsWith('.') || id.startsWith('/') || /^[A-Za-z]:/.test(id)) return false;
        return true;
      },
      output: {
        assetFileNames: (info) => (
          info.names?.some((name) => name.endsWith('.css')) ? 'core.css' : 'assets/[name][extname]'
        ),
      },
    },
    cssCodeSplit: false,
    emptyOutDir: true,
  },
});
