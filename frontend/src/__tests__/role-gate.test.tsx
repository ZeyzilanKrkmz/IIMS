import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MOCK_LEDGER } from "@/mock/audit";
import { App } from "@/App";
import { ROLE_STORAGE_KEY } from "@/lib/roleSession";

/*
 * Rol kapisi: secilen rolun DISINDAKI paneller render edilmez. Bu bir YETKI siniri
 * degil gorunum kapisidir (backend D4 denetimi ayri katmandir); sozlesme, baska bir
 * panelin icerigi hic cizilmez ve menude gorunmez olmasidir.
 */

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    createAudit: vi.fn(async () => ({
      run_id: "run_test_0001",
      request_key: "audit-rev2",
      status: "PARTIAL" as const,
      created_at: "2026-12-31T00:00:00Z",
      rule_pack_version: MOCK_LEDGER.rule_pack_version,
      source: "MOCK",
      rule_count: MOCK_LEDGER.results.length,
    })),
    getAuditResults: vi.fn(async () => MOCK_LEDGER),
    getApplication: vi.fn(async () => {
      throw new actual.ApiError(403, "FORBIDDEN", "yok");
    }),
  };
});

const LANDING_HEADING = "EK-1 denetimi, kanıtıyla birlikte.";

// Rol panelleri tembel paketlerdir (code splitting); tam paket birlikte kosarken Vite
// donusumu saniyeler surebilir. Sure gevsetmesi davranisi degil yalnizca bekleme payini
// artirir: yonlendirme ve icerik iddialari aynen gecerlidir.
const WAIT = { timeout: 10_000 } as const;
vi.setConfig({ testTimeout: 30_000 });

/** Gecerli adresi DOM'a yazar: yonlendirmeyi icerikten bagimsiz, dogrudan sinamak icin. */
function LocationProbe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}

function currentPath() {
  return screen.getByTestId("path").textContent;
}

function renderApp(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <LocationProbe />
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function railLinks() {
  const rail = screen.getByRole("navigation", { name: "Görünüm seçimi" });
  return within(rail).queryAllByRole("link");
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("rol kapisi", () => {
  it("rol seçilmeden bir panele gidilirse giriş (rol seçimi) ekranına yönlendirir", async () => {
    renderApp("/commission");
    expect(
      await screen.findByRole("heading", { name: LANDING_HEADING }, WAIT),
    ).toBeInTheDocument();
    expect(currentPath()).toBe("/giris");
    expect(
      screen.queryByText("Belge ve madde sonuçları"),
    ).not.toBeInTheDocument();
  });

  it("geçersiz saklanan değer rol sayılmaz", async () => {
    window.sessionStorage.setItem(ROLE_STORAGE_KEY, "superadmin");
    renderApp("/admin");
    expect(
      await screen.findByRole("heading", { name: LANDING_HEADING }, WAIT),
    ).toBeInTheDocument();
  });

  it("rol seçimi seçilen panele götürür ve rolü oturumda saklar", async () => {
    const user = userEvent.setup();
    renderApp("/giris");
    await user.click(screen.getByRole("link", { name: /Komisyon/ }));

    expect(
      await screen.findByText("Belge ve madde sonuçları", undefined, WAIT),
    ).toBeInTheDocument();
    expect(window.sessionStorage.getItem(ROLE_STORAGE_KEY)).toBe("commission");
  });

  it("menüde yalnızca seçilen rolün durağı görünür", async () => {
    window.sessionStorage.setItem(ROLE_STORAGE_KEY, "commission");
    renderApp("/commission");
    await screen.findByText("Belge ve madde sonuçları", undefined, WAIT);

    const names = railLinks().map((a) => a.getAttribute("href"));
    expect(names).toContain("/commission");
    expect(names).not.toContain("/student");
    expect(names).not.toContain("/admin");
  });

  it.each([
    ["student", "/commission"],
    ["student", "/admin"],
    ["commission", "/student"],
    ["commission", "/admin"],
    ["admin", "/student"],
    ["admin", "/commission"],
  ])(
    "%s rolü %s panelini AÇAMAZ, kendi paneline döner",
    async (role, forbidden) => {
      window.sessionStorage.setItem(ROLE_STORAGE_KEY, role);
      renderApp(forbidden);

      const own = `/${role}`;
      await vi.waitFor(() => expect(currentPath()).toBe(own), WAIT);
      // Adres kendi panelinde sabitlenir; yasak panel hic acilmaz.
      expect(currentPath()).not.toBe(forbidden);
      // Raydaki her bağlantı ya giriş ekranına ya da KENDİ panelinin altına gider (sekmeler
      // dahil); yasak panelin hiçbir adresi menüde görünmez.
      const hrefs = railLinks().map((a) => a.getAttribute("href") ?? "");
      expect(
        hrefs.every(
          (h) => h === "/giris" || h === own || h.startsWith(`${own}/`),
        ),
      ).toBe(true);
      expect(
        hrefs.some((h) => h === forbidden || h.startsWith(`${forbidden}/`)),
      ).toBe(false);
      expect(screen.queryByText("Belge ve madde sonuçları")).toBeNull();
    },
  );

  it("rol değiştir bağlantısı rol seçimine götürür ve yeni seçim eskisini değiştirir", async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(ROLE_STORAGE_KEY, "student");
    renderApp("/student");

    await user.click(
      await screen.findByRole("link", { name: /Rol değiştir/ }, WAIT),
    );
    expect(
      await screen.findByRole("heading", { name: LANDING_HEADING }, WAIT),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Yönetici/ }));
    expect(window.sessionStorage.getItem(ROLE_STORAGE_KEY)).toBe("admin");
    await vi.waitFor(() => {
      expect(railLinks().map((a) => a.getAttribute("href"))).toEqual(
        expect.arrayContaining(["/admin"]),
      );
    }, WAIT);
    expect(railLinks().map((a) => a.getAttribute("href"))).not.toContain(
      "/student",
    );
  });

  it("bilinmeyen adres rol seçilmiş olsa da kendi paneli içinde bulunamadı gösterir", async () => {
    window.sessionStorage.setItem(ROLE_STORAGE_KEY, "student");
    renderApp("/yok");
    expect(
      await screen.findByText("Sayfa bulunamadı", undefined, WAIT),
    ).toBeInTheDocument();
  });
});
