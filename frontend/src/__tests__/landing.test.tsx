import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Landing } from "@/screens/Landing";
import { RoleSelect } from "@/screens/RoleSelect";
import { RoleSessionProvider } from "@/lib/roleSession";
import { BrandLoader } from "@/components/BrandLoader";
import { PosterWindow, PosterLabel } from "@/components/PosterWindow";
import { RULE_PACK_VERSION } from "@/mock/audit";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Karsilama ekrani, gorunum secimi, afis gorseli ve yukleme ekraninin
 * SOZLESMESI.
 *
 * Bu testler "guzel gorunuyor mu" diye bakmaz; olculemez. Olctugu sey su:
 * gorsel katman, DURUSTLUK ve ERISILEBILIRLIK kurallarini bozuyor mu?
 */

/** jsdom'da canvas yok: 2B baglam null doner, sahne cizim yapmadan durur. */
function stubCanvas() {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
}

function setReducedMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduce : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

describe("Karsilama ekrani", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    setReducedMotion(false);
    stubCanvas();
  });
  afterEach(() => vi.restoreAllMocks());

  it("tek basligi vardir", () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("HUD okumasi GERCEK kural paketi surumunu yazar ve yeni bag/baslik eklemez", () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );
    // Uydurma olcum ya da sistem durumu degil: gercek sabit.
    expect(screen.getByText(RULE_PACK_VERSION)).toBeInTheDocument();
    expect(screen.getByText(/kural paketi/i)).toBeInTheDocument();
    // HUD dekoratiftir: ekranda hala TEK giris bagi ve TEK baslik olmali.
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("afisten baska icerik tasimaz: rol kartlari ve uzun demo metni burada degildir", () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );

    // Rol secimi bu ekranda DEGIL; `/giris` ekranindadir.
    expect(
      screen.queryByRole("navigation", { name: /Görünüm seçimi/i }),
    ).toBeNull();
    expect(screen.queryByText(/yetki sınırı değildir/i)).toBeNull();
    // Tek gezinme noktasi: gorunum secimine gecis.
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/giris");
  });

  it("demo uyarisi antet kutusunda ve YALNIZCA bir kez durur", () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );
    // Uyari afisin alt kose etiketinden antete tasindi: ayni cumle sag alt
    // kosede iki kez yazilmamali (ve iki kutu ust uste binmemeli).
    expect(screen.getAllByText(/sentetik veri/i)).toHaveLength(1);
    expect(screen.getByText(/^demo$/i)).toBeInTheDocument();
    expect(screen.getByText(/karar vermez/i)).toBeInTheDocument();
  });

  it("acilis sahnesi ATLANABILIR ve atlandiginda afis kullanilabilir kalir", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );

    const skip = screen.getByRole("button", { name: /atla/i });
    // Sahne oynarken giris bagi sekme sirasinda DEGIL (gorunmeyen odak olmaz).
    expect(screen.getByRole("link")).toHaveAttribute("tabindex", "-1");

    await user.click(skip);
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /atla/i })).toBeNull(),
    );
    expect(screen.getByRole("link")).not.toHaveAttribute("tabindex");
  });

  it("hareket azaltildiginda sahne STATIK tek kare olur: hicbir sey kipirdamaz", () => {
    setReducedMotion(true);
    const raf = vi.spyOn(window, "requestAnimationFrame");
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );

    // Sahne gosterilir (icerigi gorunsun diye) ama animasyon dongusu HIC
    // kurulmaz: tek kare cizilir. Atla dugmesi yine calisir.
    expect(screen.getByRole("button", { name: /atla/i })).toBeInTheDocument();
    expect(raf).not.toHaveBeenCalled();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/giris");
  });

  it("statik kare kendiliginden kapanir: kullaniciyi beklemez", async () => {
    setReducedMotion(true);
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );
    await waitFor(
      () => expect(screen.queryByRole("button", { name: /atla/i })).toBeNull(),
      { timeout: 6000 },
    );
    expect(screen.getByRole("link")).not.toHaveAttribute("tabindex");
  });
});

describe("Gorunum secimi ekrani", () => {
  it("tek basligi vardir ve uc gorunume baglanir", () => {
    render(
      <MemoryRouter>
        <RoleSessionProvider>
          <RoleSelect />
        </RoleSessionProvider>
      </MemoryRouter>,
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const nav = screen.getByRole("navigation", { name: /Görünüm seçimi/i });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "/student",
      "/commission",
      "/admin",
    ]);
  });

  it("rol seciminin YETKI OLMADIGINI acikca yazar", () => {
    render(
      <MemoryRouter>
        <RoleSessionProvider>
          <RoleSelect />
        </RoleSessionProvider>
      </MemoryRouter>,
    );

    // Rol secimi bir yetki sinirI gibi sunulamaz: auth yok.
    expect(screen.getByText(/yetki sınırı değildir/i)).toBeInTheDocument();
    expect(screen.getAllByText(/sentetik/i).length).toBeGreaterThan(0);
    // Makine sonucu resmi kararin yerine gecmez.
    expect(
      screen.getByText(/komisyon kararının yerine geçmez/i),
    ).toBeInTheDocument();
  });

  it("karsilama ekranina donus yolu vardir", () => {
    render(
      <MemoryRouter>
        <RoleSessionProvider>
          <RoleSelect />
        </RoleSessionProvider>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("link", { name: /Karşılama ekranı/i }),
    ).toHaveAttribute("href", "/");
  });
});

describe("Afis gorseli (PosterWindow)", () => {
  it("erisilebilir ad tasir ve sunumsal degildir", () => {
    render(
      <PosterWindow
        letters="BAUN"
        ariaLabel="BAUN — test görseli"
        tone="ink"
      />,
    );
    expect(
      screen.getByRole("img", { name: /BAUN — test görseli/i }),
    ).toBeInTheDocument();
  });

  it("kose etiketleri metin olarak okunur", () => {
    render(
      <PosterWindow
        letters="STAJ"
        ariaLabel="test"
        topLabel={<PosterLabel title="Kampüs" note="Rotası" />}
      />,
    );
    expect(screen.getByText("Kampüs")).toBeInTheDocument();
    expect(screen.getByText("Rotası")).toBeInTheDocument();
  });
});

describe("Yukleme ekrani (BrandLoader)", () => {
  it("durumu metin olarak duyurur", () => {
    render(<BrandLoader label="Görünüm yükleniyor" />);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(within(status).getByText(/Görünüm yükleniyor/i)).toBeInTheDocument();
  });

  it("SAHTE ilerleme gostermez: yuzde ya da adim sayaci yoktur", () => {
    const { container } = render(<BrandLoader />);
    // Suresi bilinmeyen bir is icin yuzde gostermek kullaniciyi yaniltir.
    expect(container.textContent ?? "").not.toMatch(/%|\d+\s*\/\s*\d+/);
    // Belirsiz ilerleme ARIA'da da deger tasimaz.
    expect(container.querySelector("[aria-valuenow]")).toBeNull();
  });
});

describe("Hareket kademesi (DESIGN s.10)", () => {
  it("bir ekranda en fazla bir kart imlece tepki verir", () => {
    // "Her ogeyi ayni oranda sallama": varsayilan kademe sakindir.
    const screens = ["StudentOverview", "AdminOverview", "CommissionReview"];
    for (const name of screens) {
      const src = readFileSync(resolve(SRC, "screens", `${name}.tsx`), "utf8");
      const focal = src.match(/depth="focal"/g) ?? [];
      expect(
        focal.length,
        `${name} icinde focal kart sayisi`,
      ).toBeLessThanOrEqual(1);
    }
  });

  it("sakin kartlar azaltilmis harekette de egilmez", () => {
    const css = readFileSync(
      resolve(SRC, "components", "Bento.module.css"),
      "utf8",
    );
    expect(css).toMatch(/prefers-reduced-motion/);
    expect(css).toMatch(/\.quiet/);
  });
});
