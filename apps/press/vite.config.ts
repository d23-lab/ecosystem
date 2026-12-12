import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig({ plugins:[react()], base:'./', resolve:{alias:{'@paged-polyfill':fileURLToPath(new URL('./node_modules/pagedjs/dist/paged.polyfill.js',import.meta.url))}} });
