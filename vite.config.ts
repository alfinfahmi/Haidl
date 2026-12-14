import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' agar bisa dibuka di GitHub Pages (subfolder) dan di dalam aplikasi Capacitor.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist' },
});
