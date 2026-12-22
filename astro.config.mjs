// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://bastienryser.ch',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  // Anciennes pages regroupées
  redirects: {
    '/profil': '/',
    '/formation': '/parcours',
    '/projets': '/autres',
  },
  build: { inlineStylesheets: 'auto' },
  prefetch: false,
  devToolbar: { enabled: false },
});
