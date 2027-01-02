import { test, expect } from "@playwright/test";
import { signInAs } from "./helpers";

/*
 * Acilista durum geri-okuma E2E (gercek backend) - TASK-022, "B yolu".
 *
 * Amac: gonderimden sonra SAYFA YENILENINCE durumun sifirlanmadigini kanitlamak.
 * Once "Revizyonu komisyona gonder" ile basvuru sunucuda SUBMITTED'e gecer; sonra
 * tam sayfa yenilemesi yapilir. Onceki surumde ekran mock akisina duserdi (oturum-ici
 * state kaybolurdu). Artik acilista GET /applications/{id} ile durum geri okunur ve
 * rozet yeniden gorunur.
 *
 * Backend in-memory ve webServer kosu boyunca ayakta kaldigindan, yenileme sonrasi
 * basvuru hala sunucudadir. Safe-denial (403) yalnizca basvuru HIC yoksa doner; burada
 * gonderim yapildigi icin yenileme sonrasi 200 + gercek durum beklenir.
 */
test("gönderimden sonra sayfa yenilense de başvuru durumu geri okunur", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.goto("/student");

  // Once gonder: basvuru sunucuda olusur ve ilerler. Alanlar sabit DEMO degil, girilir.
  await page.getByLabel("Staj yapılacak kurum").fill("Deneme Kurumu");
  await page.getByLabel("Staj türü").fill("Gönüllü");
  await page
    .getByRole("button", { name: /Revizyonu komisyona gönder/ })
    .click();
  await expect(page.getByText(/Başvuru durumu:/)).toBeVisible();

  // Tam sayfa yenilemesi: oturum-ici state sifirlanir, yalnizca sunucu gercegi kalir.
  await page.reload();

  // Acilista GET ile durum geri okundu: rozet tiklamaya gerek kalmadan yeniden gorunur.
  await expect(page.getByText(/Başvuru durumu:/)).toBeVisible();

  // Honesty: baglanti hatasi yok (geri-okuma gercekten sunucuya ulasti).
  await expect(page.getByText(/sunucuya bağlanılamadı/)).toHaveCount(0);
});
