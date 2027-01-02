import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NumberField } from "@/components/NumberField";
import { AnimatedCheckbox } from "@/components/AnimatedCheckbox";
import { Odometer } from "@/components/Odometer";
import { Tabs } from "@/components/Tabs";
import { FanStack } from "@/components/FanStack";
import { AvatarGroup } from "@/components/AvatarGroup";
import { LiveDot } from "@/components/LiveDot";
import { SplineChart } from "@/components/SplineChart";
import { TextDisperse } from "@/components/TextDisperse";
import { useState } from "react";

/*
 * Mikro-etkilesim bilesenlerinin testleri.
 *
 * Buradaki iddia "animasyon guzel gorunuyor" DEGIL: animasyonun altindaki
 * GERCEK degerin ve erisilebilir adin dogru kaldigi. Yani bir sayi kayarak
 * degisirken ekran okuyucunun gordugu deger de degismeli; bir onay kutusu
 * cizilerek belirirken yine de gercek bir <input type=checkbox> olmali.
 */

describe("Odometer", () => {
  it("gösterilen değeri metin olarak da sunar (yalnız animasyon değil)", () => {
    render(<Odometer value={147} ariaLabel="Bekleyen madde" />);
    // Ekran okuyucu icin gercek deger, anlamiyla birlikte metin olarak bulunur.
    expect(screen.getByText("Bekleyen madde: 147")).toBeInTheDocument();
  });

  it("değer değişince sunulan değer de değişir", () => {
    const { rerender } = render(<Odometer value={7} ariaLabel="Sayı" />);
    expect(screen.getByText("Sayı: 7")).toBeInTheDocument();
    rerender(<Odometer value={8} ariaLabel="Sayı" />);
    expect(screen.getByText("Sayı: 8")).toBeInTheDocument();
  });
});

describe("NumberField", () => {
  function Harness() {
    const [v, setV] = useState(20);
    return (
      <NumberField
        label="İş günü"
        value={v}
        onChange={setV}
        min={1}
        max={60}
        error={v > 60 || v < 1 ? "Aralık dışı" : null}
      />
    );
  }

  it("gerçek bir sayı girişi sunar ve değeri günceller", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText(/İş günü/);
    expect(input).toHaveAttribute("type", "number");
    await user.clear(input);
    await user.type(input, "35");
    expect(input).toHaveValue(35);
  });

  it("geçersiz değerde hatayı duyurur ve aria-invalid işaretler", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText(/İş günü/);
    await user.clear(input);
    await user.type(input, "99");
    expect(screen.getByRole("alert")).toHaveTextContent("Aralık dışı");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });
});

describe("AnimatedCheckbox", () => {
  it("gerçek bir checkbox’tır ve durumu değiştirilebilir", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <AnimatedCheckbox checked={false} onChange={onChange}>
        Tarihleri kontrol ettim
      </AnimatedCheckbox>,
    );
    const box = screen.getByRole("checkbox", { name: /Tarihleri kontrol ettim/ });
    expect(box).not.toBeChecked();
    await user.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("devre dışı bırakmak için gerekçe zorunludur ve gerekçe yazılır", () => {
    render(
      <AnimatedCheckbox checked={false} onChange={() => {}} disabledReason="Yetki doğrulanmadı">
        Onayla
      </AnimatedCheckbox>,
    );
    expect(screen.getByRole("checkbox")).toBeDisabled();
    expect(screen.getByText(/Yetki doğrulanmadı/)).toBeInTheDocument();
  });
});

describe("Tabs", () => {
  it("tablist semantiğini korur ve seçim gerçekten değişir", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [v, setV] = useState("a");
      return (
        <Tabs
          items={[
            { id: "a", label: "Birinci" },
            { id: "b", label: "İkinci" },
          ]}
          value={v}
          onChange={setV}
          label="Seri seçimi"
        />
      );
    }
    render(<Harness />);
    const list = screen.getByRole("tablist", { name: "Seri seçimi" });
    expect(within(list).getByRole("tab", { name: "Birinci" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(within(list).getByRole("tab", { name: "İkinci" }));
    expect(within(list).getByRole("tab", { name: "İkinci" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});

describe("FanStack", () => {
  it("her kart klavyeyle erişilebilir gerçek bir butondur", () => {
    render(
      <FanStack
        label="Kural kipleri"
        items={[
          { id: "k", content: <span>18 K</span> },
          { id: "v", content: <span>4 V</span> },
        ]}
      />,
    );
    const group = screen.getByRole("group", { name: "Kural kipleri" });
    expect(within(group).getAllByRole("button")).toHaveLength(2);
    // Icerik yelpaze kapaliyken de DOM'da ve okunabilir.
    expect(within(group).getByText("4 V")).toBeInTheDocument();
  });
});

describe("AvatarGroup", () => {
  it("baş harf değil, rol adını erişilebilir ad olarak verir", () => {
    render(
      <AvatarGroup
        label="Komisyon üyeleri"
        people={[
          { id: "m1", initials: "K1", role: "Komisyon üyesi 1 (sentetik)" },
          { id: "m2", initials: "K2", role: "Komisyon üyesi 2 (sentetik)" },
        ]}
      />,
    );
    const group = screen.getByRole("group", { name: "Komisyon üyeleri" });
    expect(within(group).getByText("Komisyon üyesi 1 (sentetik)")).toBeInTheDocument();
  });
});

describe("LiveDot", () => {
  it("durumu yalnız renkle değil metinle de anlatır", () => {
    render(<LiveDot state="live" label="denetim sürüyor" />);
    expect(screen.getByText(/denetim sürüyor/)).toBeInTheDocument();
  });
});

describe("SplineChart", () => {
  it("grafiğin verisini erişilebilir tablo olarak da sunar", () => {
    render(
      <SplineChart
        points={[
          { label: "2026 Bahar", value: 16 },
          { label: "2026 Yaz", value: 17 },
        ]}
        caption="Dönem başına madde"
        unit="madde"
      />,
    );
    // Kanit: ayni veri tablo olarak da var (yalniz gorsel degil).
    const table = screen.getByRole("table", { name: /Dönem başına madde/i });
    expect(within(table).getByText("2026 Bahar")).toBeInTheDocument();
    expect(within(table).getByText("16")).toBeInTheDocument();
  });

  it("her veri noktası odaklanabilir ve değerini adında taşır", () => {
    render(
      <SplineChart
        points={[{ label: "2026 Güz", value: 15 }]}
        caption="Seri"
        unit="madde"
      />,
    );
    expect(screen.getByRole("button", { name: /2026 Güz.*15/ })).toBeInTheDocument();
  });
});

describe("TextDisperse", () => {
  it("metni karakterlere bölse de okunabilir metin olarak sunar", () => {
    render(<TextDisperse text="Revizyon 2 yüklendi" />);
    expect(screen.getByText("Revizyon 2 yüklendi")).toBeInTheDocument();
  });
});
