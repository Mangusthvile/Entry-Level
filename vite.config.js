import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the built site works from any folder, including GitHub Pages.
  base: './',
  server: {
    open: true,
  },
});
