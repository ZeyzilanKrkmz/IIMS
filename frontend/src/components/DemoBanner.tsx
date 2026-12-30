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
    <div
      className="demo-banner"
      role="note"
      title="Veriler sentetiktir; gerçek öğrenci, kurum, PDF veya komisyon kararı değildir. Rol seçimi yalnızca görünüm içindir; yetkilendirme backend tarafında yapılır (geliştirme ortamı)."
    >
      <span className="demo-banner__tag">DEMO</span>
      <span className="demo-banner__text">
        Sentetik veri - gerçek karar, onay veya belge değildir.
        {note ? <span> {note}</span> : null}
      </span>
    </div>
  );
}
