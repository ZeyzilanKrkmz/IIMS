/*
 * DemoBanner - AGENTS.md / DESIGN 1.6 + 12: işlev hazır değilse yanıltıcı
 * başarı gösterilmez. Bu banner, verilerin MOCK olduğunu ve yetkinin backend'de
 * olmadığını açıkça belirtir. Yanıltmamak için kalıcı ve görünür.
 */
interface DemoBannerProps {
  /** Ek baglam (orn. "Audit sonuclari sentetik"). */
  note?: string;
}

export function DemoBanner({ note }: DemoBannerProps) {
  return (
    <div className="demo-banner" role="note">
      <strong>DEMO / MOCK.</strong> Veriler sentetiktir; gerçek öğrenci, kurum, PDF
      veya komisyon kararı değildir. Rol seçimi yalnızca görünüm içindir - yetkilendirme
      backend tarafında yapılır (şu an auth yok, dev-only).
      {note ? <span> {note}</span> : null}
    </div>
  );
}
