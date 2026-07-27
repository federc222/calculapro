import { defineConfig } from 'astro/config';

// CalculaPro - Astro config
// Site estático, sin integraciones extra. Todo el JS corre en el navegador.
export default defineConfig({
  site: 'https://calculapro.vercel.app',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
  compressHTML: true,
});
