import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './', // relative asset paths, so it works at a domain root or a sub-path
  plugins: [react()],
  server: {
    port: 5173,
    // wait until a file is fully written, so a half-saved one is never served
    watch: { awaitWriteFinish: { stabilityThreshold: 120, pollInterval: 20 } },
  },
});
