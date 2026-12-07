import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The Tauri CLI sets TAURI_ENV_PLATFORM; the service worker is only for the plain web build.
const tauri = !!process.env.TAURI_ENV_PLATFORM;

export default defineConfig({
  clearScreen: false,
  server: { port: 5173, strictPort: true, host: process.env.TAURI_DEV_HOST || false },
  plugins: [
    VitePWA({
      disable: tauri,
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Open Chess 3D',
        short_name: 'Chess 3D',
        description: 'Open-source 3D chess: play against Stockfish in your browser.',
        theme_color: '#1b1d22',
        background_color: '#1b1d22',
        display: 'standalone',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,wasm,json,png,svg,glb}'],
        maximumFileSizeToCacheInBytes: 50 * 1024 * 1024, // Stockfish WASM is large
      },
    }),
  ],
});
