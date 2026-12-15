import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from the 4DXO.com root, so the base is absolute.
export default defineConfig({
  base: '/',
  plugins: [
    react(),
    {
      // GitHub Pages serves 404.html for unknown paths; make it a copy of the app
      // so /<game-code> URLs load it and the router takes over.
      name: 'spa-404-fallback',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const index = bundle['index.html'];
        if (index && index.type === 'asset') {
          this.emitFile({ type: 'asset', fileName: '404.html', source: index.source });
        }
      },
    },
  ],
  // Not strict: if busy, Vite picks the next free port.
  // content/ (player-facing rules text) sits outside apps/web, so allow reading it.
  server: { port: 5180, fs: { allow: ['../..'] } },
});
