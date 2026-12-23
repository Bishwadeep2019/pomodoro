import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './', // relative asset paths, so it works at a domain root or a sub-path
  plugins: [react()],
  server: { port: 5173 },
});
