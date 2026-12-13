import { defineConfig } from '@playwright/test';
const baseURL = 'http://127.0.0.1:4292/librarian/';
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL },
  webServer: { url: baseURL, command: 'pnpm preview --host 127.0.0.1 --port 4292 --strictPort' },
});
