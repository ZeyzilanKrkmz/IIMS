import { useMemo, useState } from "react";
import styles from "./AdminOverview.module.css";
import { Section, EmptyState } from "@/components/Section";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { StackedBars } from "@/components/StackedBars";
import { docStatus } from "@/lib/status";
import { ADMIN_ROWS, ADMIN_SERIES, ADMIN_GROUPS } from "@/mock/workflow";
import type { AdminRow } from "@/mock/workflow";

type SortKey = "applicationRef" | "term" | "pendingMatters";
type SortDir = "asc" | "desc";

/**
 * Yonetici Genel Bakis (docs/DESIGN.md s.7.3).
 * Arama ve siralama GERCEKTEN calisir (s.8: sahte kontrol yok).
 * Yonetim islemleri yetki dogrulanmadigi icin devre disidir; devre disi olma
 * sebebi acikca yazilir.
 */
export function AdminOverview() {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("applicationRef");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const rows = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    const filtered = q
      ? ADMIN_ROWS.filter(
          (r) =>
            r.applicationRef.toLocaleLowerCase("tr").includes(q) ||
            r.term.toLocaleLowerCase("tr").includes(q) ||
            r.humanDecision.toLocaleLowerCase("tr").includes(q),
        )
      : [...ADMIN_ROWS];

    filtered.sort((a, b) => {
      let cmp: number;
      if (sortKey === "pendingMatters") cmp = a.pendingMatters - b.pendingMatters;
      else cmp = String(a[sortKey]).localeCompare(String(b[sortKey]), "tr");
      return sortDir === "asc" ? cmp : -cmp;
    });
    return filtered;
  }, [query, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function sortHeader(key: SortKey, label: string) {
    const active = key === sortKey;
    return (
      <th scope="col" aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
        <button type="button" className={styles.sortBtn} onClick={() => toggleSort(key)}>
          {label}
          <span className={styles.sortArrow} aria-hidden="true">
            {active ? (sortDir === "asc" ? "▲" : "▼") : "↕"}
          </span>
          <span className="sr-only">
            {active
              ? sortDir === "asc"
                ? " (artan sıralı, değiştirmek için tıklayın)"
                : " (azalan sıralı, değiştirmek için tıklayın)"
              : " (sıralamak için tıklayın)"}
          </span>
        </button>
      </th>
    );
  }

  const totalPending = ADMIN_ROWS.reduce((s, r) => s + r.pendingMatters, 0);
  const withoutRun = ADMIN_ROWS.filter((r) => r.machineStatus === "NONE").length;

  return (
    <>
      <header className={styles.head}>
        <h1 className={styles.title}>Yönetici genel bakış</h1>
        <p className={styles.lead}>
          Yetkiniz dahilindeki başvurular, makine denetimi durumu ve bekleyen madde sayıları. Bu
          ekrandaki her değer sentetiktir ve gerçek bir raporlama kaynağına bağlı değildir.
        </p>
      </header>

      <Section eyebrow="Özet" title="Mevcut durum" aside="kaynak: MOCK">
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{ADMIN_ROWS.length}</span>
            <span className={styles.statLabel}>Listelenen başvuru</span>
            <span className={styles.statNote}>Sentetik kayıt</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{withoutRun}</span>
            <span className={styles.statLabel}>Denetim çalıştırılmamış</span>
            <span className={styles.statNote}>Belge eksik veya beklemede</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{totalPending}</span>
            <span className={styles.statLabel}>Toplam bekleyen madde</span>
            <span className={styles.statNote}>V/H dahil değerlendirilmeyenler</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>0</span>
            <span className={styles.statLabel}>Resmi komisyon kararı</span>
            <span className={styles.statNote}>Karar uç noktası yok</span>
          </div>
        </div>
      </Section>

      <Section eyebrow="Dağılım" title="Dönem ve kategori kırılımı" id="chart">
        <p className={styles.contractWarning}>
          <strong>Sözleşme uyarısı:</strong> dönem × kategori raporlama sözleşmesi henüz tanımlı
          değil (ilgili tasarım dokümanı yok). Aşağıdaki seriler tamamen <strong>MOCK</strong>’tur,
          gerçek bir metriğin yerine geçmez ve karar için kullanılamaz.
        </p>
        <Card>
          <StackedBars
            series={ADMIN_SERIES}
            groups={ADMIN_GROUPS}
            caption="Dönem başına EK-1 madde sonucu dağılımı (sentetik)"
            sourceNote="kaynak: MOCK, raporlama sözleşmesi tanımsız"
          />
        </Card>
      </Section>

      <Section eyebrow="Başvurular" title="Başvuru tablosu" id="table">
        <div className={styles.toolbar}>
          <div className={styles.search}>
            <label className={styles.searchLabel} htmlFor="admin-search">
              Başvuru, dönem veya karar durumunda ara
            </label>
            <input
              id="admin-search"
              type="search"
              className={styles.searchInput}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="örn. BSV-2026 veya Beklemede"
            />
          </div>
          <span className={styles.resultCount} aria-live="polite">
            {rows.length} / {ADMIN_ROWS.length} kayıt
          </span>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="Aramanıza uyan kayıt yok"
            action={
              <Button variant="secondary" size="sm" onClick={() => setQuery("")}>
                Aramayı temizle
              </Button>
            }
          >
            “{query}” ifadesi listedeki hiçbir başvuru, dönem veya karar durumuyla eşleşmedi.
          </EmptyState>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className="sr-only">
                Başvuru listesi; sütun başlıklarından sıralanabilir.
              </caption>
              <thead>
                <tr>
                  {sortHeader("applicationRef", "Başvuru")}
                  {sortHeader("term", "Dönem")}
                  <th scope="col" className={styles.plainTh}>
                    Belge durumu
                  </th>
                  <th scope="col" className={styles.plainTh}>
                    Makine denetimi
                  </th>
                  {sortHeader("pendingMatters", "Bekleyen madde")}
                  <th scope="col" className={styles.plainTh}>
                    İnsan kararı
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row: AdminRow) => {
                  const s = docStatus(row.docState);
                  return (
                    <tr key={row.id}>
                      <td className={styles.ref}>{row.applicationRef}</td>
                      <td>{row.term}</td>
                      <td>
                        <StatusBadge tone={s.tone} label={s.label} glyph={s.glyph} size="sm" />
                      </td>
                      <td>
                        {row.machineStatus === "NONE" ? (
                          <StatusBadge
                            tone="neutral"
                            label="Çalışmadı"
                            glyph="○"
                            size="sm"
                          />
                        ) : (
                          <StatusBadge
                            tone="info"
                            label={row.machineStatus}
                            glyph="•"
                            size="sm"
                          />
                        )}
                      </td>
                      <td className={styles.num}>{row.pendingMatters}</td>
                      <td>{row.humanDecision}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section eyebrow="Yönetim" title="Yapılandırma işlemleri" id="admin-actions">
        <Card>
          <div className={styles.actions}>
            <div className={styles.actionRow}>
              <div className={styles.actionText}>
                <p className={styles.actionTitle}>Kural paketi yayımla</p>
                <p className={styles.actionNote}>
                  Yeni bir S1 kural paketi sürümünü etkinleştirir. Geçmiş denetim sonuçları
                  değişmez; sonuçlar kendi paket sürümüne sabitlidir.
                </p>
              </div>
              <Button variant="secondary" disabled>
                Yetki doğrulanmadı
              </Button>
            </div>

            <div className={styles.actionRow}>
              <div className={styles.actionText}>
                <p className={styles.actionTitle}>Takvim anlık görüntüsü güncelle</p>
                <p className={styles.actionNote}>
                  M21/M26 için tatil ve akademik pencere tanımlarını günceller. Eksik takvim
                  tahmin edilmez; kapsam dışı tarihler “bilinmiyor” olarak işaretlenir.
                </p>
              </div>
              <Button variant="secondary" disabled>
                Yetki doğrulanmadı
              </Button>
            </div>

            <div className={styles.actionRow}>
              <div className={styles.actionText}>
                <p className={styles.actionTitle}>Kullanıcı ve rol yönetimi</p>
                <p className={styles.actionNote}>
                  İdari yetki matrisi henüz tanımlı değil. Rol değişikliği kalıcı ve etkisi geniş
                  bir işlem olduğu için yetki doğrulanmadan sunulmaz.
                </p>
              </div>
              <Button variant="secondary" disabled>
                Yetki doğrulanmadı
              </Button>
            </div>
          </div>
          <p className={styles.contractWarning}>
            Bu işlemlerin hiçbiri bu sürümde çalışmaz: kimlik doğrulama, yetkilendirme ve ilgili uç
            noktalar yok. Butonlar sahte başarı göstermemek için devre dışı bırakılmıştır.
          </p>
        </Card>
      </Section>
    </>
  );
}
