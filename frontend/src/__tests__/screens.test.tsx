import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { MOCK_LEDGER } from "@/mock/audit";
import { ApiError, getApplication } from "@/lib/api";
import { CommissionReview } from "@/screens/CommissionReview";
import { AdminOverview } from "@/screens/AdminOverview";
import { StudentOverview } from "@/screens/StudentOverview";

// Audit okuma yolu artik gercek API istemcisi uzerinden calisir. Testte o istemci
// mock'lanir ve deterministik MOCK_LEDGER dondurulur: ekran sozlesmesi (durumlar,
// filtre, ayrim) sabit veriyle sinanir, gercek ag cagrisi yapilmaz.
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
    // Workflow gonderme: DRAFT olustur -> SUBMITTED gonder (sunucu-surumlu basari).
    createApplication: vi.fn(async () => ({
      application_id: "demo-app-bsv-2026-0147",
      owner_id: "demo-student",
      status: "DRAFT",
      version: 1,
      internship_type: "GÖNÜLLÜ",
      organization_name: "Örnek Teknoloji A.Ş. (sentetik)",
      submitted_at: null,
    })),
    submitApplication: vi.fn(async () => ({
      application_id: "demo-app-bsv-2026-0147",
      owner_id: "demo-student",
      status: "SUBMITTED",
      version: 2,
      internship_type: "GÖNÜLLÜ",
      organization_name: "Örnek Teknoloji A.Ş. (sentetik)",
      submitted_at: "2026-12-31T00:00:00Z",
    })),
    // Acilista geri-okuma: varsayilan olarak bu demo ogrenci icin henuz gorunur bir
    // basvuru YOK (backend safe-denial 403). Boylece ekran acilista mock akisini gosterir.
    getApplication: vi.fn(async () => {
      throw new actual.ApiError(403, "FORBIDDEN", "yok");
    }),
  };
});

/**
 * Ekranlar artik SEKMELIDIR: hangi bolumun ciziledigi adresin son parcasina
 * bagli (bkz. lib/panelTabs.ts). Bu yuzden test de bir rota icinde acilir ve
 * gerekirse sekmeyi acikca secer. Sekme verilmezse ekran ILK sekmesini acar -
 * uygulamadaki davranisin aynisi.
 */
/*
 * Sekmeler arasi gezinmek icin kucuk baglar. Sekme DEGISSE DE ekran bileseni
 * ayni ornek olarak kalir (yalnizca :tab parametresi degisir), boylece bir
 * sekmede yapilan islemin digerine yansidigi gercekten test edilebilir.
 */
const TAB_SLUGS = ["ozet", "rota", "belgeler", "hareketler", "maddeler", "karar", "kapsam"];

function TabLinks() {
  return (
    <nav>
      {TAB_SLUGS.map((t) => (
        <Link key={t} to={`/panel/${t}`}>
          sekme:{t}
        </Link>
      ))}
    </nav>
  );
}

function renderRouted(ui: ReactElement, tab?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[tab ? `/panel/${tab}` : "/panel"]}>
        <Routes>
          <Route
            path="/panel/:tab?"
            element={
              <>
                {ui}
                <TabLinks />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Komisyon belge inceleme", () => {
  it("revizyon ile sonuç aynı kayda aittir: kaydı olmayan revizyon başka sonucu göstermez", async () => {
    const user = userEvent.setup();
    renderRouted(<CommissionReview />);

    // Guncel revizyonun (rev 2) sonuclari sunucudan gelince gorunur.
    expect(await screen.findByText(/Belge ve madde sonuçları/i)).toBeInTheDocument();

    // Denetim kaydi olmayan revizyona gecilince sonuclar GIZLENIR.
    await user.click(screen.getByRole("button", { name: /Revizyon 1/i }));
    expect(await screen.findByText(/makine denetim kaydı yok/i)).toBeInTheDocument();
    expect(screen.queryByText(/Belge ve madde sonuçları/i)).not.toBeInTheDocument();
  });

  it("gerçek PDF olmadığını açıkça belirtir", async () => {
    renderRouted(<CommissionReview />);
    expect(await screen.findByText(/şematik alan haritasıdır/i)).toBeInTheDocument();
  });

  it("AI bulgusu ile komisyon ortak kararını ayrı alanlarda sunar", async () => {
    renderRouted(<CommissionReview />, "karar");
    expect(await screen.findByText("AI denetim bulgusu")).toBeInTheDocument();
    expect(screen.getByText("Komisyon ortak kararı")).toBeInTheDocument();
    // Resmi karar verilemez: kaydetme devre disi.
    expect(screen.getByRole("button", { name: /Ortak kararı kaydet/i })).toBeDisabled();
  });

  it("durum filtresi gerçekten çalışır", async () => {
    const user = userEvent.setup();
    renderRouted(<CommissionReview />);

    // Once sonuclar yuklenmeli.
    await screen.findByRole("list", { name: "Madde sonuçları" });
    await user.click(screen.getByRole("button", { name: "Uygun değil" }));
    const list = screen.getByRole("list", { name: "Madde sonuçları" });
    // Yalnizca 1 FAIL maddesi var (M4).
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("Yönetici genel bakış", () => {
  it("arama tabloyu gerçekten filtreler", async () => {
    const user = userEvent.setup();
    renderRouted(<AdminOverview />, "basvurular");

    const table = () => screen.getByRole("table", { name: /Başvuru listesi/i });
    expect(within(table()).getAllByRole("row")).toHaveLength(6); // 1 baslik + 5 kayit

    await user.type(screen.getByRole("searchbox"), "0147");
    expect(within(table()).getAllByRole("row")).toHaveLength(2); // 1 baslik + 1 kayit
  });

  it("eşleşme yoksa anlamlı boş durum gösterir", async () => {
    const user = userEvent.setup();
    renderRouted(<AdminOverview />, "basvurular");

    await user.type(screen.getByRole("searchbox"), "zzzzz");
    expect(screen.getByText(/Aramanıza uyan kayıt yok/i)).toBeInTheDocument();
  });

  it("sıralama sütun başlığından değişir ve aria-sort bildirir", async () => {
    const user = userEvent.setup();
    renderRouted(<AdminOverview />, "basvurular");

    const header = screen.getByRole("columnheader", { name: /Bekleyen madde/i });
    expect(header).toHaveAttribute("aria-sort", "none");

    await user.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "ascending");
  });

  it("yetkisiz yönetim işlemleri devre dışıdır ve sebebi yazılıdır", () => {
    renderRouted(<AdminOverview />, "yapilandirma");
    const buttons = screen.getAllByRole("button", { name: /Yetki doğrulanmadı/i });
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) expect(b).toBeDisabled();
  });

  it("raporlama sözleşmesinin tanımsız olduğunu bildirir", () => {
    renderRouted(<AdminOverview />, "kirilim");
    expect(screen.getByText(/raporlama sözleşmesi henüz tanımlı/i)).toBeInTheDocument();
  });
});

describe("Öğrenci genel bakış", () => {
  it("bilinmeyen aşamalara sahte ilerleme atamaz", async () => {
    renderRouted(<StudentOverview />, "rota");
    // findAll hem senkron var olani bulur hem de bekleyen sorguyu bosaltir.
    expect((await screen.findAllByText("Durum bilinmiyor")).length).toBeGreaterThan(0);
  });

  it("kurum/tür girilmeden gönder butonu devre dışıdır", async () => {
    renderRouted(<StudentOverview />);
    // findBy: bekleyen acilis sorgusunu da bosaltir.
    expect(await screen.findByRole("button", { name: /Revizyonu komisyona gönder/i })).toBeDisabled();
  });

  it("gönderim butonu gerçek workflow sonucunu gösterir (sunucu-sürümlü başarı)", async () => {
    const user = userEvent.setup();
    renderRouted(<StudentOverview />);

    // Artik sabit DEMO yok: once basvuru alanlari girilmeli.
    await user.type(screen.getByLabelText("Staj yapılacak kurum"), "Deneme Kurumu");
    await user.type(screen.getByLabelText("Staj türü"), "Gönüllü");

    await user.click(screen.getByRole("button", { name: /Revizyonu komisyona gönder/i }));

    // Sunucu DRAFT->SUBMITTED dondurdugu icin "Gönderildi"; mesaj sunucu durumunu tasir.
    expect(await screen.findByRole("button", { name: "Gönderildi" })).toBeInTheDocument();
    expect(screen.getByText(/durum: SUBMITTED/)).toBeInTheDocument();

    /*
     * Durum ekranin geri kalanina YANSIR (TASK-018). Bolumler artik ayri
     * sekmelerde oldugu icin ayni anda gorunmuyorlar; garanti, sekme
     * degistirildiginde durumun ORADA da dogru olmasidir. Ekran bileseni
     * sekme degisince yeniden olusturulmaz, yalniz :tab parametresi degisir.
     */
    // Once ozetin KENDISINDE: sekme degistirmeden, gonderim yapilan yerde.
    expect(screen.getByText(/Başvuru durumu: Komisyona iletildi · sürüm 2/)).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "sekme:rota" }));
    expect(screen.getByText(/Başvuru durumu: Komisyona iletildi · sürüm 2/)).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "sekme:hareketler" }));
    expect(
      screen.getByText(/Komisyona gönderildi — sunucu durumu: SUBMITTED \(sürüm 2\)/),
    ).toBeInTheDocument();
    // Honesty: basarisizlik yolunun sahte onay gostermedigi submit-revision.test.ts'te.
  }, 15_000); // Tek basina ~3 sn; tam paket yuk altinda 5 sn varsayilanini asabiliyordu.

  it("açılışta sunucudaki başvuru durumunu geri okur ve yansıtır (TASK-022)", async () => {
    // Bu testte backend'de zaten SUBMITTED bir basvuru var: acilista GET onu geri okur,
    // hic tiklama olmadan durum rozeti ekrana yansir (yenilemede sifirlanmaz davranisi).
    vi.mocked(getApplication).mockResolvedValueOnce({
      application_id: "demo-app-bsv-2026-0147",
      owner_id: "demo-student",
      status: "SUBMITTED",
      version: 2,
      internship_type: "GÖNÜLLÜ",
      organization_name: "Örnek Teknoloji A.Ş. (sentetik)",
      submitted_at: "2026-12-31T00:00:00Z",
    });
    renderRouted(<StudentOverview />, "rota");

    expect(
      await screen.findByText(/Başvuru durumu: Komisyona iletildi · sürüm 2/),
    ).toBeInTheDocument();
  });

  it("açılışta başvuru yoksa (403 safe-denial) durum rozeti/uyarı göstermez, mock akışına düşer", async () => {
    // Varsayilan mock getApplication -> 403. Rozet yok; etkin asama LiveDot'u gorunur.
    // 403 "durum yok"tur, HATA DEGIL: okuma-hatasi uyarisi CIKMAMALI.
    renderRouted(<StudentOverview />, "rota");
    expect(await screen.findByText(/Etkin aşama:/)).toBeInTheDocument();
    expect(screen.queryByText(/Başvuru durumu:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/sunucudan şu an okunamadı/)).not.toBeInTheDocument();
  });

  it("açılışta durum 403 DIŞI hatayla okunamazsa dürüst, ayrı bir uyarı gösterir", async () => {
    // Ag/5xx gercek hatadir (403 gibi "durum yok" degil): ekran mock akisina duser ama
    // durumun okunamadigini ACIKCA soyler. Uyari, maddelerin uygun oldugunu iddia ETMEZ.
    vi.mocked(getApplication).mockRejectedValueOnce(
      new ApiError(0, "NETWORK", "Sunucuya bağlanılamadı."),
    );
    renderRouted(<StudentOverview />, "rota");

    expect(
      await screen.findByText(/Başvuru durumu sunucudan şu an okunamadı \(NETWORK\)/),
    ).toBeInTheDocument();
    // Durum rozeti (basari) gosterilmez; onaylandi/ilerledi iddiasi yok.
    expect(screen.queryByText(/Başvuru durumu: /)).not.toBeInTheDocument();
  });

  it("başvuru durumu ÖZET sekmesinde de tek bakışta görünür", async () => {
    vi.mocked(getApplication).mockResolvedValueOnce({
      application_id: "demo-app-bsv-2026-0147",
      owner_id: "demo-student",
      status: "SUBMITTED",
      version: 2,
      internship_type: "GÖNÜLLÜ",
      organization_name: "Örnek Teknoloji A.Ş. (sentetik)",
      submitted_at: "2026-12-31T00:00:00Z",
    });
    renderRouted(<StudentOverview />, "ozet");

    // Bolumler sekmelere bolundugunde durum yalniz "Rota"da kalmisti.
    expect(
      await screen.findByText(/Başvuru durumu: Komisyona iletildi · sürüm 2/),
    ).toBeInTheDocument();
  });

  it("özetteki durum göstergesi rota sekmesiyle AYNI şeyi söyler", async () => {
    const user = userEvent.setup();
    vi.mocked(getApplication).mockResolvedValue({
      application_id: "demo-app-bsv-2026-0147",
      owner_id: "demo-student",
      status: "SUBMITTED",
      version: 2,
      internship_type: "GÖNÜLLÜ",
      organization_name: "Örnek Teknoloji A.Ş. (sentetik)",
      submitted_at: "2026-12-31T00:00:00Z",
    });
    renderRouted(<StudentOverview />, "ozet");
    const ozette = await screen.findByText(/Başvuru durumu: Komisyona iletildi · sürüm 2/);
    expect(ozette).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "sekme:rota" }));
    expect(
      screen.getByText(/Başvuru durumu: Komisyona iletildi · sürüm 2/),
    ).toBeInTheDocument();
  });

  it("özet, durum YOKKEN (403) sahte bir rozet uydurmaz", async () => {
    // Varsayilan mock getApplication -> 403. 403 "durum yok"tur, hata degil:
    // Ozet'te de rozet cikmamali, okuma-hatasi uyarisi da cikmamali.
    renderRouted(<StudentOverview />, "ozet");
    expect(await screen.findByText(/Etkin aşama:/)).toBeInTheDocument();
    expect(screen.queryByText(/Başvuru durumu:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/sunucudan şu an okunamadı/)).not.toBeInTheDocument();
  });

  it("belge destesi otomatik dönmez; kullanıcı kontrolüyle ilerler", async () => {
    const user = userEvent.setup();
    renderRouted(<StudentOverview />, "belgeler");

    expect(await screen.findByText(/1 \/ 4 — EK-1/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sonraki belge" }));
    expect(screen.getByText(/2 \/ 4 — EK-1A/)).toBeInTheDocument();
  });

  it("makine denetimi sayıları gerçek ledger'dan gelir", async () => {
    renderRouted(<StudentOverview />);
    // MOCK_LEDGER: 25 madde, 18 K degerlendirildi. Ozet metni sunucu sonucundan turetilir.
    expect(await screen.findByText(/25 maddenin 18/)).toBeInTheDocument();
  });
});
