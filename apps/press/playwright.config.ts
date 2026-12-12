import {defineConfig} from '@playwright/test';

const dev = process.env.PRESS_DEV === '1';
const port = dev ? 5187 : 4173;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  outputDir: dev ? 'test-results/dev' : 'test-results/preview',
  testDir: './e2e',
  timeout: 240000,
  use: {baseURL, browserName:'chromium', trace:'retain-on-failure', screenshot:'only-on-failure'},
  webServer: {
    command: `pnpm ${dev ? 'dev --force' : 'preview'} --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
