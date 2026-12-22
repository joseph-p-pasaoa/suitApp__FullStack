import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    // keeps the original `import { ReactComponent as Icon } from './icon.svg'` imports working;
    // the other SVGs (the reaction icons) stay plain image URLs
    svgr({
      include: ['**/icons/*.svg', '**/logo_200112.svg'],
      svgrOptions: { exportType: 'named', ref: true, svgo: false, titleProp: true }
    })
  ],
  server: { port: 3000 },
  build: { outDir: 'build' },
  test: { environment: 'jsdom' }
});
