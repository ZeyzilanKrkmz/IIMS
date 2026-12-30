/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// docs/03 section 5: Vite dev proxy to the FastAPI backend (same-origin in prod).
// The /api proxy is harmless when the backend is down; the SPA falls back to
// clearly labeled MOCK data (see src/api/client.ts).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: false,
  },
});
