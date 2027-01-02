import type { Page } from "@playwright/test";

/** `src/lib/roleSession.tsx` ile ayni anahtar ve rol adlari. */
const ROLE_STORAGE_KEY = "iims.view-role";
export type ViewRole = "student" | "commission" | "admin";

/**
 * Sayfa acilmadan ONCE gorunum rolunu sessionStorage'a yazar (rol secim ekranindan
 * gecmeyi taklit eder). Rol kapisi testleri bunu KULLANMAZ; gercek secim akisini tiklar.
 */
export async function signInAs(page: Page, role: ViewRole): Promise<void> {
  await page.addInitScript(
    ([key, value]) => window.sessionStorage.setItem(key, value),
    [ROLE_STORAGE_KEY, role] as const,
  );
}
