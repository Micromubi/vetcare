import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { buildWorker } from './scripts/build-worker.mjs';

export default defineConfig({
  plugins: [
    react(),
    { name: 'vetcare-offline', apply: 'build', writeBundle({ dir }) { buildWorker(dir); } },
  ],
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
});
