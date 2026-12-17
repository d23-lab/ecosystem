import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const local = { host: '127.0.0.1', port: 4292, strictPort: true };
export default defineConfig({
  base: '/librarian/',
  publicDir: false,
  plugins: [
    react(),
    {
      name: 'local-collection-policy',
      apply: 'build',
      transformIndexHtml() {
        return [
          {
            tag: 'meta',
            injectTo: 'head-prepend',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content:
                "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'",
            },
          },
        ];
      },
    },
  ],
  server: local,
  preview: local,
});
