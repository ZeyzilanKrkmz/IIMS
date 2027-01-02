import { test, expect } from "@playwright/test";

/*
 * Rol kapisi E2E (gercek tarayici). Rol secimi ekranindan gercekten TIKLANIR;
 * yardimci `signInAs` burada kullanilmaz. Bu bir GORUNUM kapisidir, yetki siniri degil:
 * backend D4 denetimi ayri katmandir ve burada sinanmaz.
 */

const NAV = { name: "Görünüm seçimi" } as const;

test.describe("rol kapısı", () => {
  test("rol seçilmeden panel adresi giriş ekranına döner", async ({ page }) => {
    await page.goto("/commission");
    await expect(page).toHaveURL(/\/giris$/);
    await expect(
      page.getByRole("heading", { name: "EK-1 denetimi, kanıtıyla birlikte." }),
    ).toBeVisible();
    await expect(page.getByText("Belge ve madde sonuçları")).toHaveCount(0);
  });

  test("seçilen rolün paneli açılır, diğer paneller adresle de açılamaz", async ({
    page,
  }) => {
    await page.goto("/giris");
    await page.getByRole("link", { name: /Komisyon/ }).click();
    await expect(page).toHaveURL(/\/commission$/);
    await expect(page.getByText("Belge ve madde sonuçları")).toBeVisible();

    // Menüde yalnızca komisyon durağı vardır.
    const rail = page.getByRole("navigation", NAV);
    await expect(rail.getByRole("link", { name: /Öğrenci/ })).toHaveCount(0);
    await expect(rail.getByRole("link", { name: /Yönetici/ })).toHaveCount(0);

    // Adres çubuğundan başka panele gitmek kendi paneline geri yönlendirir.
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/commission$/);
    await page.goto("/student");
    await expect(page).toHaveURL(/\/commission$/);
  });

  test("sayfa yenilenince rol korunur, rol değiştirince panel değişir", async ({
    page,
  }) => {
    await page.goto("/giris");
    await page.getByRole("link", { name: /Yönetici/ }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.reload();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("link", { name: "Rol değiştir" }).click();
    await expect(page).toHaveURL(/\/giris$/);
    await page.getByRole("link", { name: /Öğrenci/ }).click();
    await expect(page).toHaveURL(/\/student$/);
    await expect(
      page.getByRole("navigation", NAV).getByRole("link", { name: /Yönetici/ }),
    ).toHaveCount(0);
  });
});
