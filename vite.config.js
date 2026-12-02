import { defineConfig } from 'vite';
import { savesPlugin } from './scripts/saves-plugin.js';

export default defineConfig({
  // Relative paths so the built site works from any folder, including GitHub Pages.
  base: './',
  // The High Scores are kept in saves/high-scores.json in this folder (scripts/saves-plugin.js).
  plugins: [savesPlugin()],
  server: {
    open: true,
    // Don't watch folders the game never loads from. assets-src holds the
    // downloaded art packs (about 32,000 files): watching it made the first
    // page load take 30 to 45 seconds.
    watch: {
      ignored: ['**/assets-src/**', '**/dist/**', '**/docs/**', '**/saves/**'],
    },
  },
  // The game has one page. Without this, Vite searches every folder (assets-src
  // included) for .html files before it serves the first script.
  optimizeDeps: {
    entries: ['index.html'],
  },
});
