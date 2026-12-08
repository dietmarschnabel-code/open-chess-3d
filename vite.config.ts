import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));

// The Tauri CLI sets TAURI_ENV_PLATFORM; the service worker is only for the plain web build.
const tauri = !!process.env.TAURI_ENV_PLATFORM;

export default defineConfig({
  clearScreen: false,
  build: {
    chunkSizeWarningLimit: 1000, // Three.js alone is ~700 kB minified
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: { port: 5173, strictPort: true, host: process.env.TAURI_DEV_HOST || false },
  plugins: [
    {
      // Ship the changelog with every web build (and therefore with the desktop/Android apps).
      name: 'emit-changelog',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'CHANGELOG.md', source: readFileSync('CHANGELOG.md', 'utf8') });
      },
    },
    VitePWA({
      disable: tauri,
      registerType: 'autoUpdate',
      includeAssets: ['openchess3d.svg'],
      manifest: {
        name: 'Open Chess 3D',
        short_name: 'Chess 3D',
        description: 'Open-source 3D chess: play against Stockfish in your browser.',
        theme_color: '#1b1d22',
        background_color: '#1b1d22',
        display: 'standalone',
        icons: [
          { src: 'icons/openchess3d-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/openchess3d-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/openchess3d-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,wasm,json,png,svg,glb}'],
        maximumFileSizeToCacheInBytes: 50 * 1024 * 1024, // Stockfish WASM is large
      },
    }),
  ],
});
