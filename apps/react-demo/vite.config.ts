import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5181, strictPort: false },
  preview: { host: '127.0.0.1', port: 4174 },
  optimizeDeps: {
    exclude: ['@ocean-office-viewer/core', '@ocean-office-viewer/react', '@ocean-office-viewer/core-plugins'],
  },
});
