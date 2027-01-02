import { test, expect } from "@playwright/test";
import { signInAs } from "./helpers";

/*
 * Audit OKUMA yolu E2E smoke (gercek backend + Vite dev proxy).
 *
 * Mutlu yol testleri GERCEK backend'e `missing-student-no` fixture'i uzerinden
 * vurur (K: M1 FAIL, kalan 17 PASS, 7 V/H NOT_EVALUATED). Hata yolu, API
 * isteklerini tarayicida iptal ederek backend'in erisilemez oldugu durumu
 * benzetir ve ekranin SAHTE veri degil, acik hata gosterdigini dogrular.
 */

test.describe("audit okuma yolu (canli backend)", () => {
  test("ogrenci ekrani gercek ledger'dan ozet ve FAIL maddesini gosterir", async ({
    page,
  }) => {
    await signInAs(page, "student");
    await page.goto("/student");

    // Hero ozeti canli backend'den turetilir. Bu tam ifade yalnizca dinamik
    // hero'da bulunur (rota asamasindaki statik notta degil), bu yuzden gercek
    // fetch'i kanitlar.
    await expect(
      page.getByText(/makine denetimi çalıştı\. 25 maddenin 18/),
    ).toBeVisible();

    // Veri-gudumlu anlati: missing-student-no -> ilk FAIL M1 (Ogrenci numarasi).
    // Sabit "Madde 4 e-posta" metni kaldirildi; baslik gercek FAIL'den turetilir.
    await expect(
      page.getByRole("heading", { name: /Öğrenci numarası/ }),
    ).toBeVisible();
  });

  test("komisyon ekrani canli sonuclari ve calisan filtreyi gosterir", async ({
    page,
  }) => {
    await signInAs(page, "commission");
    await page.goto("/commission");

    await expect(page.getByText("Belge ve madde sonuçları")).toBeVisible();

    // run_id GERCEK backend'den gelen 32 hanelik hex'tir (mock run_demo_0001 degil).
    const copyBtn = page.getByRole("button", {
      name: /Çalıştırma kimliğini kopyala/,
    });
    await expect(copyBtn).toHaveAccessibleName(
      /Çalıştırma kimliğini kopyala: [0-9a-f]{32}/,
    );

    // Durum filtresi canli veri uzerinde gercekten calisir: yalnizca 1 FAIL (M1).
    await page
      .getByRole("button", { name: "Uygun değil", exact: true })
      .click();
    const list = page.getByRole("list", { name: "Madde sonuçları" });
    await expect(list.getByRole("listitem")).toHaveCount(1);
  });

  test("backend ulasilamazsa SAHTE veri degil, durust hata gosterir", async ({
    page,
  }) => {
    // Tum API cagrilarini iptal et: backend erisilemez durumunu benzetir.
    await signInAs(page, "student");
    await page.route("**/api/**", (route) => route.abort());
    await page.goto("/student");

    // Acik hata metni (hero'ya ozgu): "...sonucu su an alinamadi...".
    await expect(page.getByText(/sonucu şu an alınamadı/)).toBeVisible();

    // Dinamik hero ozeti GOSTERILMEZ: sahte sayi uretilmez (bos alan "uygun"
    // anlamina gelmez). Not: ayni rakamlar statik rota notunda bulunabilir; bu
    // yuzden yalnizca dinamik hero ifadesinin yoklugunu dogrularuz.
    await expect(
      page.getByText(/makine denetimi çalıştı\. 25 maddenin/),
    ).toHaveCount(0);
  });
});
