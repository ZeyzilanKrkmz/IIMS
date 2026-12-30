import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CardSwap } from "@/components/CardSwap";
import { Card } from "@/components/Card";
import * as components from "@/components";
import { SPRING_SOFT, springFor } from "@/lib/motion";

/**
 * 3D derinlik ve fizik katmaninin SOZLESMESI (docs/DESIGN.md s.10).
 *
 * Buradaki testler animasyonun "guzel gorundugunu" olcmez - olculemez. Olctugu
 * sey su: efektler ISLEVI ve ERISILEBILIRLIGI bozmuyor mu? Yani 3D egim,
 * surukleme ve yay hareketi kapali oldugunda da ayni icerik, ayni gezinme ve
 * ayni etiketler duruyor mu?
 */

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

const __dirname = dirname(fileURLToPath(import.meta.url));

const ITEMS = [
  { id: "a", title: "Birinci kart" },
  { id: "b", title: "İkinci kart" },
  { id: "c", title: "Üçüncü kart" },
];

function Deck({ draggable = true }: { draggable?: boolean }) {
  return (
    <CardSwap
      items={ITEMS}
      getKey={(i) => i.id}
      label="Test destesi"
      draggable={draggable}
      renderCard={(item) => <h3>{item.title}</h3>}
      caption={(item, i, count) => `${i + 1} / ${count} — ${item.title}`}
      prevAriaLabel="Önceki kart"
      nextAriaLabel="Sonraki kart"
    />
  );
}

describe("CardSwap — fizik katmani işlevi bozmaz", () => {
  beforeEach(() => setReducedMotion(false));
  afterEach(() => vi.restoreAllMocks());

  it("otomatik dönmez: bekleyince kart değişmez", async () => {
    vi.useFakeTimers();
    render(<Deck />);
    const before = screen.getByText(/1 \/ 3/).textContent;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(screen.getByText(/1 \/ 3/).textContent).toBe(before);
    vi.useRealTimers();
  });

  it("yalnızca ön kart erişilebilir; arkadakiler aria-hidden", () => {
    const { container } = render(<Deck />);
    const cards = container.querySelectorAll("article");
    expect(cards).toHaveLength(3);
    expect(cards[0].getAttribute("aria-hidden")).toBe("false");
    expect(cards[1].getAttribute("aria-hidden")).toBe("true");
  });

  it("önceki/sonraki butonları alan adını taşır (sentezlenmiş etiket değil)", () => {
    render(<Deck />);
    expect(screen.getByRole("button", { name: "Sonraki kart" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Önceki kart" })).toBeInTheDocument();
  });

  it("sürükleme kapalıyken ipucu gösterilmez", () => {
    render(<Deck draggable={false} />);
    expect(screen.queryByText(/sürükleyerek/i)).not.toBeInTheDocument();
  });

  it("sürükleme kapalıyken de önceki/sonraki ile tam tur atılır", async () => {
    const user = userEvent.setup();
    render(<Deck draggable={false} />);
    await user.click(screen.getByRole("button", { name: "Önceki kart" }));
    // Geriye sarma dizinin sonuna gider (dongu), bilgi kaybolmaz
    expect(screen.getByText(/3 \/ 3 — Üçüncü kart/)).toBeInTheDocument();
  });
});

describe("Card — 3D eğim etkileşimi bozmaz", () => {
  beforeEach(() => setReducedMotion(false));
  afterEach(() => vi.restoreAllMocks());

  it("eğim açıkken de buton rolü, erişilebilir ad ve tıklama korunur", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Card onClick={onClick} ariaLabel="Eğimli kart" tilt>
        <span>içerik</span>
      </Card>,
    );
    const button = screen.getByRole("button", { name: "Eğimli kart" });
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("eğim yalnızca tıklanabilir kartta uygulanır; statik kart buton olmaz", () => {
    const { container } = render(<Card tilt>statik</Card>);
    expect(within(container).queryByRole("button")).toBeNull();
  });
});

describe("prefers-reduced-motion koruması", () => {
  /*
   * NOT: motion kütüphanesi reduced-motion tercihini modül yüklenirken bir kez
   * okuduğu için, tercihi test içinde değiştirip React ağacını yeniden
   * doğrulamak güvenilir değil. Bu yüzden korumayı iki ölçülebilir yerden
   * sınıyoruz: (1) geçiş seçen saf fonksiyon, (2) CSS seviyesindeki güvenlik
   * ağı. Bu, "animasyon kapandı" iddiasını gerçek kanıta bağlar.
   */
  it("springFor, hareket azaltıldığında sıfır süreli geçiş döndürür", () => {
    expect(springFor(true, SPRING_SOFT)).toEqual({ duration: 0 });
    expect(springFor(false, SPRING_SOFT)).toBe(SPRING_SOFT);
    // null (tercih bilinmiyor) hareketi kapatmaz
    expect(springFor(null, SPRING_SOFT)).toBe(SPRING_SOFT);
  });

  it("token'lar ve 3D katman CSS seviyesinde de hareketi kaldırır", () => {
    const src = resolve(__dirname, "..");
    const tokens = readFileSync(resolve(src, "styles/tokens.css"), "utf-8");
    const tilt = readFileSync(resolve(src, "components/Tilt3D.module.css"), "utf-8");

    expect(tokens).toMatch(/prefers-reduced-motion: reduce/);
    // Sureler sifirlanir
    expect(tokens).toMatch(/--motion-base:\s*0ms/);
    // 3D egim ve parlama tamamen kalkar
    expect(tilt).toMatch(/prefers-reduced-motion: reduce/);
    expect(tilt).toMatch(/transform:\s*none/);
  });
});

describe("Bileşen envanteri", () => {
  it("kanonik adların tamamı dışa aktarılır", () => {
    for (const name of [
      "AppShell",
      "Button",
      "Card",
      "CardSwap",
      "DemoBanner",
      "GradientText",
      "RouteLine",
      "RouteSendButton",
      "StackedBars",
      "StatusBadge",
      "VersionStack",
    ]) {
      expect(components).toHaveProperty(name);
    }
  });
});
