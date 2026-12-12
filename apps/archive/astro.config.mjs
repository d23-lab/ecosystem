import { validateMarkdown } from './media.mjs';
import { defineConfig } from 'astro/config';
const pages = process.env.D23_PAGES === 'true';
export default defineConfig({ markdown: { remarkPlugins: [validateMarkdown] }, output: 'static', trailingSlash: 'always', ...(pages ? { site: 'https://d23-lab.es', base: '/' } : {}) });
