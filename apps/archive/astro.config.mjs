import { validateMarkdown } from './media.mjs';
import { defineConfig } from 'astro/config';
const pages = process.env.D23_PAGES === 'true';
const review = {
  name: 'd23-local-review',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command === 'dev') injectRoute({
        pattern: '/design/review-02/',
        entrypoint: './src/review-02/Review.astro',
      });
    },
  },
};
export default defineConfig({ integrations: [review], markdown: { remarkPlugins: [validateMarkdown] }, output: 'static', trailingSlash: 'always', ...(pages ? { site: 'https://d23-lab.es', base: '/' } : {}) });
