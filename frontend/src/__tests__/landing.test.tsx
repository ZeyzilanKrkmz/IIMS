import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Landing } from "@/screens/Landing";
import { BrandLoader } from "@/components/BrandLoader";
import { PosterWindow, PosterLabel } from "@/components/PosterWindow";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Giris sayfasi, afis gorseli ve yukleme ekraninin SOZLESMESI.
 *
 * Bu testler "guzel gorunuyor mu" diye bakmaz; olculemez. Olctugu sey su:
 * gorsel katman, DURUSTLUK ve ERISILEBILIRLIK kurallarini bozuyor mu?
 */

describe("Giris sayfasi", () => {
  it("tek basligi vardir ve uc gorunume baglanir", () => {
    render(
      <MemoryRouter>
        <Landing />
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
        <Landing />
      </MemoryRouter>,
    );

    // Rol secimi bir yetki sinirI gibi sunulamaz: auth yok.
    expect(screen.getByText(/yetki sınırı değildir/i)).toBeInTheDocument();
    expect(screen.getAllByText(/sentetik/i).length).toBeGreaterThan(0);
    // Makine sonucu resmi kararin yerine gecmez.
    expect(screen.getByText(/komisyon kararının yerine geçmez/i)).toBeInTheDocument();
  });
});

describe("Afis gorseli (PosterWindow)", () => {
  it("erisilebilir ad tasir ve sunumsal degildir", () => {
    render(
      <PosterWindow letters="BAUN" ariaLabel="BAUN — test görseli" tone="ink" />,
    );
    expect(screen.getByRole("img", { name: /BAUN — test görseli/i })).toBeInTheDocument();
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
      expect(focal.length, `${name} icinde focal kart sayisi`).toBeLessThanOrEqual(1);
    }
  });

  it("sakin kartlar azaltilmis harekette de egilmez", () => {
    const css = readFileSync(resolve(SRC, "components", "Bento.module.css"), "utf8");
    expect(css).toMatch(/prefers-reduced-motion/);
    expect(css).toMatch(/\.quiet/);
  });
});
