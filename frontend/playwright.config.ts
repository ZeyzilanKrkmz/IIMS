import { defineConfig, devices } from "@playwright/test";

/*
 * Uctan uca (E2E) smoke: audit OKUMA yolunun gercek backend uzerinden calistigini
 * tarayicida dogrular. `webServer` hem backend'i (uvicorn) hem frontend'i (Vite)
 * baslatir, hazir olmalarini bekler ve testler bitince kapatir; yani test
 * kendi kendine yeterlidir ve tekrarlanabilir. Veri sentetik MOCK fixture'dir;
 * gercek PII yoktur.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // Backend: in-memory adapter (IIMS_DATABASE_URL set degil) -> deterministik.
      command: "python -m uvicorn app.main:app --port 8000",
      cwd: "../backend",
      url: "http://localhost:8000/health",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      stdout: "pipe",
      stderr: "pipe",
    },
    {
      command: "npm run dev -- --port 5173 --strictPort",
      url: "http://localhost:5173",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
