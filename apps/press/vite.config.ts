import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

// Paged.js 0.4 exports its CJS entry but blocks deep package imports.
// Resolve the sibling browser bundle as a file, keeping Vite's URL query.
const entry = createRequire(import.meta.url).resolve('pagedjs');
const polyfill = resolve(dirname(entry), '../dist/paged.polyfill.js');

export default defineConfig({
  plugins: [react()],
  base: './',
  // Keep the classic script out of the development ESM pre-bundle.
  optimizeDeps: { exclude: ['@paged-polyfill?url', '@paged-polyfill'] },
  resolve: { alias: { '@paged-polyfill?url': polyfill + '?url' } },
});
