// Build for the file you can send to friends: one HTML file that opens offline by double-click (file://).
// Run with `npm run build:share`; the result lands in dist-share/.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  build: {
    outDir: 'dist-share',
    emptyOutDir: true,
    // one file has no room for the separate three / view3d / chapters files of the normal build
    chunkSizeWarningLimit: 100000,
    rolldownOptions: {
      output: { codeSplitting: false },
    },
  },
});
