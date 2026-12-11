import { defineConfig } from 'astro/config';
const pages = process.env.D23_PAGES === 'true';
export default defineConfig({ output: 'static', trailingSlash: 'always', ...(pages ? { site: 'https://d23-lab.github.io', base: '/ecosystem' } : {}) });
