import { defineConfig } from 'vite';
import { resolve }      from 'path';


export default defineConfig({
  build: {
    outDir:   'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
      },
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  css: {
    postcss: './postcss.config.mjs',
  },
});