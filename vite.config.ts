import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  // three.js pèse à lui seul plus de 500 ko
  build: { chunkSizeWarningLimit: 900 },
  plugins: [react()],
});
