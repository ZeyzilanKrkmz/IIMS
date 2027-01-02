/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { configDefaults } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// Kampus Rotasi SPA. Audit OKUMA yolu gercek backend'e baglidir (dev proxy);
// workflow gonderme ve V/H gorsel motoru hala yok.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // `/api` istekleri backend'e tasinir: ayni kaynak, CORS gerekmez, backend
  // degismez. Hedef `VITE_BACKEND_ORIGIN` ile degistirilebilir (varsayilan 8000).
  server: {
    proxy: {
      "/api": {
        target: process.env.VITE_BACKEND_ORIGIN ?? "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: true,
    // Playwright E2E (e2e/) vitest ile DEGIL, `npm run test:e2e` ile kosar.
    exclude: [...configDefaults.exclude, "e2e/**"],
  },
});
