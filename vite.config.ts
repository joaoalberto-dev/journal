import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // A new version takes over on the next visit; the page is never
      // reloaded under the user, so nothing being typed is lost.
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      manifest: {
        name: "Journal",
        short_name: "Journal",
        description: "A minimalist personal journal that runs in your browser.",
        lang: "en",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#f8f6f1",
        theme_color: "#f8f6f1",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Take control of the tab that installed it, so the very first
        // visit is already usable offline.
        clientsClaim: true,
        // Precache the app itself and the Latin font files.
        globPatterns: ["**/*.{js,css,html,svg,png}", "assets/literata-latin*.woff2"],
        // Emoji data for other languages is fetched only if ever needed
        // (every two-letter locale chunk except en).
        globIgnores: ["assets/[a-df-z][a-z]-*.js", "assets/e[a-mo-z]-*.js"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            // Hashed, immutable build assets not in the precache.
            urlPattern: ({ url }) => url.pathname.includes("/assets/"),
            handler: "CacheFirst",
            options: { cacheName: "assets", expiration: { maxEntries: 100 } },
          },
        ],
      },
    }),
  ],
  // Relative asset URLs + hash routing: the build runs from any static path.
  base: "./",
  build: {
    // The editor chunk is large by nature and only loads with the day view.
    chunkSizeWarningLimit: 800,
  },
});
