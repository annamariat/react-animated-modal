import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/* Демо-страница библиотеки, публикуется на GitHub Pages */
export default defineConfig({
  root: 'demo',
  base: '/react-animated-modal/',
  plugins: [react()],
  server: { port: 4100 },
  build: { outDir: '../demo-dist', emptyOutDir: true },
});
