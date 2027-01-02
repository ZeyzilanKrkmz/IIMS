/**
 * Panel sekmeleri.
 *
 * Her rol goruumu eskiden TEK sayfada, bolum bolum akiyordu. Bolumler artik
 * ayri sekmelere dagitildi ve sekmeler sol raydan (sidebar) seciliyor.
 *
 * Sekmeler ROTA'dir (`/student/rota` gibi): adres cubugunda gorunur, geri
 * tusu calisir, bagi paylasilabilir. Sekme yalnizca hangi bolumun
 * GOSTERILDIGINI degistirir; hicbir veri, yetki ya da karar sekmeye bagli
 * degildir. Yetki siniri hala YOKTUR (docs/DESIGN s.3, s.9.1).
 */

export interface PanelTab {
  /** Rotadaki parca: /student/<slug> */
  slug: string;
  label: string;
  /** Rayda etiketin altinda duran kisa aciklama; ekran okuyucuya da gider. */
  note: string;
}

export const PANEL_TABS: Readonly<Record<string, readonly PanelTab[]>> = {
  "/student": [
    { slug: "ozet", label: "Özet", note: "sıradaki iş ve madde özeti" },
    { slug: "rota", label: "Rota", note: "staj rotası ve iş günü ön kontrolü" },
    { slug: "belgeler", label: "Belgeler", note: "belgelerim ve sigorta bildirimi" },
    { slug: "hareketler", label: "Hareketler", note: "son hareketler" },
  ],
  "/commission": [
    { slug: "maddeler", label: "Maddeler", note: "revizyon seçimi ve madde sonuçları" },
    { slug: "karar", label: "Karar", note: "makine bulgusu ve komisyon kararı" },
    { slug: "kapsam", label: "Kapsam", note: "bu ekranda ne yok" },
  ],
  "/admin": [
    { slug: "ozet", label: "Özet", note: "dönem seyri ve bekleyen işler" },
    { slug: "kirilim", label: "Kırılım", note: "dönem ve kategori kırılımı" },
    { slug: "basvurular", label: "Başvurular", note: "başvuru tablosu" },
    { slug: "yapilandirma", label: "Yapılandırma", note: "yapılandırma işlemleri" },
  ],
};

/** Bir durağın sekmeleri; tanımsız durak icin bos dizi. */
export function tabsFor(base: string): readonly PanelTab[] {
  return PANEL_TABS[base] ?? [];
}

/**
 * Adresten etkin sekmeyi cozer.
 *
 * Bilinmeyen ya da eksik bir parca ILK sekmeye duser: uydurma bir sekme
 * gostermektense tanimli olanla baslanir.
 */
export function resolveTab(base: string, slug: string | undefined): string {
  const tabs = tabsFor(base);
  if (tabs.length === 0) return "";
  if (slug && tabs.some((t) => t.slug === slug)) return slug;
  return tabs[0].slug;
}
