import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { ReactElement } from "react";
import { CommissionReview } from "@/screens/CommissionReview";
import { AdminOverview } from "@/screens/AdminOverview";
import { StudentOverview } from "@/screens/StudentOverview";

function renderRouted(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe("Komisyon belge inceleme", () => {
  it("revizyon ile sonuç aynı kayda aittir: kaydı olmayan revizyon başka sonucu göstermez", async () => {
    const user = userEvent.setup();
    renderRouted(<CommissionReview />);

    // Baslangicta guncel revizyonun (rev 2) sonuclari gorunur.
    expect(screen.getByText(/Belge ve madde sonuçları/i)).toBeInTheDocument();

    // Denetim kaydi olmayan revizyona gecilince sonuclar GIZLENIR.
    await user.click(screen.getByRole("button", { name: /Revizyon 1/i }));
    expect(screen.getByText(/makine denetim kaydı yok/i)).toBeInTheDocument();
    expect(screen.queryByText(/Belge ve madde sonuçları/i)).not.toBeInTheDocument();
  });

  it("gerçek PDF olmadığını açıkça belirtir", () => {
    renderRouted(<CommissionReview />);
    expect(screen.getByText(/şematik alan haritasıdır/i)).toBeInTheDocument();
  });

  it("AI bulgusu ile komisyon ortak kararını ayrı alanlarda sunar", () => {
    renderRouted(<CommissionReview />);
    expect(screen.getByText("AI denetim bulgusu")).toBeInTheDocument();
    expect(screen.getByText("Komisyon ortak kararı")).toBeInTheDocument();
    // Resmi karar verilemez: kaydetme devre disi.
    expect(screen.getByRole("button", { name: /Ortak kararı kaydet/i })).toBeDisabled();
  });

  it("durum filtresi gerçekten çalışır", async () => {
    const user = userEvent.setup();
    renderRouted(<CommissionReview />);

    await user.click(screen.getByRole("button", { name: "Uygun değil" }));
    const list = screen.getByRole("list", { name: "Madde sonuçları" });
    // Yalnizca 1 FAIL maddesi var (M4).
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("Yönetici genel bakış", () => {
  it("arama tabloyu gerçekten filtreler", async () => {
    const user = userEvent.setup();
    renderRouted(<AdminOverview />);

    const table = () => screen.getByRole("table", { name: /Başvuru listesi/i });
    expect(within(table()).getAllByRole("row")).toHaveLength(6); // 1 baslik + 5 kayit

    await user.type(screen.getByRole("searchbox"), "0147");
    expect(within(table()).getAllByRole("row")).toHaveLength(2); // 1 baslik + 1 kayit
  });

  it("eşleşme yoksa anlamlı boş durum gösterir", async () => {
    const user = userEvent.setup();
    renderRouted(<AdminOverview />);

    await user.type(screen.getByRole("searchbox"), "zzzzz");
    expect(screen.getByText(/Aramanıza uyan kayıt yok/i)).toBeInTheDocument();
  });

  it("sıralama sütun başlığından değişir ve aria-sort bildirir", async () => {
    const user = userEvent.setup();
    renderRouted(<AdminOverview />);

    const header = screen.getByRole("columnheader", { name: /Bekleyen madde/i });
    expect(header).toHaveAttribute("aria-sort", "none");

    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "ascending");
  });

  it("yetkisiz yönetim işlemleri devre dışıdır ve sebebi yazılıdır", () => {
    renderRouted(<AdminOverview />);
    const buttons = screen.getAllByRole("button", { name: /Yetki doğrulanmadı/i });
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) expect(b).toBeDisabled();
  });

  it("raporlama sözleşmesinin tanımsız olduğunu bildirir", () => {
    renderRouted(<AdminOverview />);
    expect(screen.getByText(/raporlama sözleşmesi henüz tanımlı/i)).toBeInTheDocument();
  });
});

describe("Öğrenci genel bakış", () => {
  it("bilinmeyen aşamalara sahte ilerleme atamaz", () => {
    renderRouted(<StudentOverview />);
    expect(screen.getAllByText("Durum bilinmiyor").length).toBeGreaterThan(0);
  });

  it("gönderim sahte başarı göstermez, gerçek hatayı bildirir", async () => {
    const user = userEvent.setup();
    renderRouted(<StudentOverview />);

    await user.click(screen.getByRole("button", { name: /Revizyonu komisyona gönder/i }));

    // Buton "Gönderildi" demez; gercek sonucu (hata) bildirir.
    expect(await screen.findByRole("button", { name: "Gönderilemedi" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Gönderildi" })).not.toBeInTheDocument();
    expect(screen.getByText(/Hiçbir kayıt oluşturulmadı/i)).toBeInTheDocument();
  });

  it("belge destesi otomatik dönmez; kullanıcı kontrolüyle ilerler", async () => {
    const user = userEvent.setup();
    renderRouted(<StudentOverview />);

    expect(screen.getByText(/1 \/ 4 — EK-1/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sonraki belge" }));
    expect(screen.getByText(/2 \/ 4 — EK-1A/)).toBeInTheDocument();
  });
});
