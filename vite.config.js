import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // relative paths, so the built game works at https://4maticlk.github.io/TigerSkin/ and from any folder
  base: './',
  // the same port the game has always used locally, so saves in this browser (kept per address) carry over
  server: { port: 8765, strictPort: true },
  // the game is one bundle, mostly story text and three.js; no need to split it
  build: { chunkSizeWarningLimit: 2200 },
});
