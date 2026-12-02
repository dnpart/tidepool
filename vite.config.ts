import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the site from /tidepool/
const base = '/tidepool/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // A new version waits until the player taps Restart on Home's bar (src/app/updates.ts), so it never reloads mid-game
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      manifest: {
        name: 'Tidepool',
        short_name: 'Tidepool',
        description: 'Calming mini games',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#E4F3F0',
        theme_color: '#173B47',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // driftwood.html is a stand-alone page for choosing the Driftwood palette (design/dog-deck/share.tsx): players
        // don't download it, and opening it on a phone with Tidepool installed shows the page, not the app
        globIgnores: ['driftwood.html'],
        navigateFallback: `${base}index.html`,
        navigateFallbackDenylist: [/\/driftwood\.html$/],
      },
    }),
  ],
});
