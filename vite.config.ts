import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/* Сборка библиотеки: ES-модуль и CommonJS, React не попадает в бандл */
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: 'src/entry.ts',
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
      cssFileName: 'style',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
    },
    sourcemap: true,
  },
});
