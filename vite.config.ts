import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import flowbiteReact from "flowbite-react/plugin/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import packageJson from "./package.json" with { type: "json" };

export default defineConfig({
  plugins: [
    tailwindcss(),
    reactRouter(),
    flowbiteReact(),
    VitePWA({
      registerType: "prompt",
      injectRegister: null,
      manifest: false,
      outDir: "build/client",
      workbox: {
        globPatterns: ["**/*.css", "sw-recovery.js", "map-styles/*.json"],
        additionalManifestEntries: [{ url: "__spa-fallback.html", revision: packageJson.version }],
        navigateFallback: "__spa-fallback.html",
        navigateFallbackDenylist: [/\.\w+$/, /^\/(?:embed|auth\/callback)(?:[/?]|$)/],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/assets\/[^/]+\.m?js$/,
            handler: "CacheFirst",
            options: {
              cacheName: "app-chunks",
              expiration: { maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5180,
    strictPort: true,
  },
  resolve: {
    tsconfigPaths: true,
  },
});
