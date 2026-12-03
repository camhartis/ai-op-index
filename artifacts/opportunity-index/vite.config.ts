import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 5173);
// Vite is a preview/build tool only. Every HTML page is a static build input.
export default defineConfig({
  root,
  base: '/',
  publicDir: 'public',
  server: {
    host: '0.0.0.0',
    port,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port,
    strictPort: true,
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: path.resolve(root, 'index.html'),
        about: path.resolve(root, 'about.html'),
        verification: path.resolve(root, 'verification.html'),
        disclosure: path.resolve(root, 'disclosure.html'),
        categories: path.resolve(root, 'categories.html'),
      },
    },
  },
});
