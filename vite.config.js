import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // relative paths, so the built game works at https://4maticlk.github.io/TigerSkin/ and from any folder
  base: './',
  // the same port the game has always used locally, so saves in this browser (kept per address) carry over
  server: { port: 8765, strictPort: true },
  build: {
    // three.js, the 3D drawing code and the chapters' story text each get a file of their own: the browser fetches them
    // side by side, and an update to the story does not make a phone download three.js again
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three/, priority: 30 },
            { name: 'view3d', test: /src[\\/]game[\\/]view3d[\\/]/, priority: 20 },
            { name: 'chapters', test: /src[\\/]game[\\/]chapters[\\/]/, priority: 10 },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 1300,
  },
});
