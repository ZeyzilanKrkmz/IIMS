import { test, expect } from "@playwright/test";
import { signInAs } from "./helpers";

/*
 * Workflow GONDERME yolu E2E (gercek backend). "Revizyonu komisyona gonder"
 * butonu DRAFT basvuru olusturur ve submit eder; sonuc sunucudan gelir.
 *
 * Backend in-memory ve her kosuda yeni baslar, bu yuzden ilk tik SUBMITTED uretir.
 * CI retry'inde demo basvuru zaten SUBMITTED olabilir; bu da gecerli bir sunucu
 * sonucudur ("zaten komisyona gonderilmis"). Her iki durumda da yazma yolu
 * sunucuya ulasmis demektir, o yuzden iddia ikisini de kabul eder; onemli olan
 * baglanti hatasi OLMAMASIdir (sahte onay zaten RouteSendButton'da imkansiz).
 */
test("revizyonu komisyona gonder butonu gercek workflow'a yazar", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.goto("/student");

  // Basvuru alanlari artik sabit DEMO degil; once girilmeli (buton aksi halde devre disi).
  await page.getByLabel("Staj yapılacak kurum").fill("Deneme Kurumu");
  await page.getByLabel("Staj türü").fill("Gönüllü");

  await page
    .getByRole("button", { name: /Revizyonu komisyona gönder/ })
    .click();

  // Sunucu sonucu: yeni gonderim -> SUBMITTED, veya zaten gonderilmis.
  await expect(
    page.getByText(/durum: SUBMITTED|Zaten komisyona gönderilmiş/),
  ).toBeVisible();

  // Baglanti hatasi gorunmez: yazma yolu gercekten sunucuya ulasti.
  await expect(page.getByText(/sunucuya bağlanılamadı/)).toHaveCount(0);

  // Durum ekranin geri kalanina yansir (TASK-018): rota kartinda gercek durum
  // rozeti. Yeni gonderimde SUBMITTED, retry'de zaten gonderilmis bir ileri durum.
  await expect(page.getByText(/Başvuru durumu:/)).toBeVisible();
});
