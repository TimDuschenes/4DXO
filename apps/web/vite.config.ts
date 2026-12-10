import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the static build works on GitHub Pages under any repo path.
export default defineConfig({
  base: './',
  plugins: [react()],
  // Not strict: if busy, Vite picks the next free port.
  // content/ (player-facing rules text) sits outside apps/web, so allow reading it.
  server: { port: 5180, fs: { allow: ['../..'] } },
});
