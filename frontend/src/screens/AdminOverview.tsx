import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { resolveTab } from "@/lib/panelTabs";
import styles from "./AdminOverview.module.css";
import { EmptyState } from "@/components/Section";
import { Button } from "@/components/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { StackedBars } from "@/components/StackedBars";
import { BentoGrid, BentoCard, BentoLayer, BentoPopOut } from "@/components/Bento";
import { GlassPanel } from "@/components/Glass";
import { Odometer } from "@/components/Odometer";
import { SplineChart } from "@/components/SplineChart";
import { AvatarGroup } from "@/components/AvatarGroup";
import { LiveDot } from "@/components/LiveDot";
import { Tabs } from "@/components/Tabs";
import { FanStack } from "@/components/FanStack";
import { RowCardList, RowCard } from "@/components/RowCard";
import { docStatus } from "@/lib/status";
import { ADMIN_ROWS, ADMIN_SERIES, ADMIN_GROUPS, COMMISSION_MEMBERS } from "@/mock/workflow";
import type { AdminRow } from "@/mock/workflow";

type SortKey = "applicationRef" | "term" | "pendingMatters";
type SortDir = "asc" | "desc";

/**
 * Yonetici Genel Bakis - 3D Bento-Grid Dashboard (docs/DESIGN.md s.7.3).
 *
 * Arama ve siralama GERCEKTEN calisir (s.8: sahte kontrol yok). Yonetim
 * islemleri yetki dogrulanmadigi icin devre disidir ve sebebi yazilidir.
 *
 * SAYI DURUSTLUGU (s.2): bu ekrandaki her sayi `ADMIN_ROWS` / `ADMIN_GROUPS`
 * mock verisinden TURETILIR. Kartlari doldurmak icin sayi uydurulmaz; karsiligi
 * olmayan bir deger "yok" olarak yazilir.
 */
export function AdminOverview() {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("applicationRef");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [serie, setSerie] = useState<string>(ADMIN_SERIES[0].key);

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

  /* --- Turetilmis gercek degerler --- */
  const totalPending = ADMIN_ROWS.reduce((s, r) => s + r.pendingMatters, 0);
  const withoutRun = ADMIN_ROWS.filter((r) => r.machineStatus === "NONE").length;
  const awaitingHuman = ADMIN_ROWS.filter((r) => r.humanDecision === "Beklemede").length;

  // Grafik serisi: secilen kategorinin donem bazli seyri (gercek mock serisi)
  const activeSerie = ADMIN_SERIES.find((s) => s.key === serie) ?? ADMIN_SERIES[0];
  const splinePoints = ADMIN_GROUPS.map((g) => ({
    label: g.period,
    value: g.values[activeSerie.key] ?? 0,
  }));

  /*
   * Etkin sekme adresten gelir (/admin/basvurular). Bilinmeyen parca ILK
   * sekmeye duser.
   */
  const { tab: tabParam } = useParams();
  const tab = resolveTab("/admin", tabParam);

  return (
    <div className={styles.page}>
      <BentoGrid>
        {/* ===================== ÖZET ===================== */}
        {tab === "ozet" && (
          <>
          {/* ---------- Hero: donem seyri ---------- */}
          <BentoCard width={8} tall ink strong popOut depth="focal" ariaLabel="Dönem seyri">
            <BentoLayer depth={1}>
              <div className={styles.heroTop}>
                <div>
                  <span className={`${styles.cardEyebrowInk} hud-mark`}>Dönem seyri</span>
                  <h2 className={`${styles.cardTitle} ${styles.onInkTitle}`}>
                    {activeSerie.label}
                  </h2>
                </div>
                <Tabs
                  items={ADMIN_SERIES.map((s) => ({ id: s.key, label: s.label }))}
                  value={serie}
                  onChange={setSerie}
                  label="Grafik serisi seçimi"
                  onInk
                />
              </div>
            </BentoLayer>

            {/* Grafik kart sinirindan hafifce tasar (pop-out derinligi) */}
            <BentoPopOut>
              <SplineChart
                points={splinePoints}
                caption={`Dönem başına ${activeSerie.label} (sentetik)`}
                unit="madde"
                height={170}
              />
            </BentoPopOut>

            {/* Cam istatistik seridi: hero'nun uzerinde yuzer */}
            <BentoLayer depth={2}>
              <GlassPanel strong className={styles.heroStrip}>
                <span className={styles.stripItem}>
                  <span className={styles.stripValue}>
                    <Odometer value={ADMIN_ROWS.length} ariaLabel="Listelenen başvuru" />
                  </span>
                  <span className={styles.stripLabel}>Listelenen başvuru</span>
                </span>
                <span className={styles.stripItem}>
                  <span className={styles.stripValue}>
                    <Odometer value={totalPending} ariaLabel="Toplam bekleyen madde" />
                  </span>
                  <span className={styles.stripLabel}>Toplam bekleyen madde</span>
                </span>
                <span className={styles.stripItem}>
                  <span className={styles.stripValue}>
                    <Odometer value={withoutRun} ariaLabel="Denetim çalıştırılmamış" />
                  </span>
                  <span className={styles.stripLabel}>Denetim çalıştırılmamış</span>
                </span>
              </GlassPanel>
            </BentoLayer>
          </BentoCard>

          {/* ---------- Insan karari bekleyen ---------- */}
          <BentoCard width={4} strong ariaLabel="İnsan kararı bekleyen">
            <BentoLayer depth={1}>
              <div className={styles.statHead}>
                <span className={`${styles.cardEyebrow} hud-mark`}>İnsan kararı</span>
                <LiveDot state="busy" label="beklemede" />
              </div>
            </BentoLayer>
            <BentoLayer depth={2}>
              <span className={styles.statValue}>
                <Odometer value={awaitingHuman} ariaLabel="İnsan kararı bekleyen başvuru" />
              </span>
            </BentoLayer>
            <BentoLayer depth={1} className={styles.statFoot}>
              <p className={styles.cardNote}>
                Makine sonucu komisyon kararı değildir. Resmî karar sayısı: <strong>0</strong> —
                bu sürümde karar uç noktası yok.
              </p>
            </BentoLayer>
          </BentoCard>

          {/* ---------- Komisyon ---------- */}
          <BentoCard width={4} strong ariaLabel="Komisyon">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrow} hud-mark`}>Komisyon</span>
              <h2 className={styles.cardTitle}>İnceleme ekibi</h2>
            </BentoLayer>
            <BentoLayer depth={2}>
              <AvatarGroup people={COMMISSION_MEMBERS} label="Komisyon üyeleri (sentetik)" />
            </BentoLayer>
            <BentoLayer depth={1} className={styles.statFoot}>
              <p className={styles.cardNote}>
                Bu kişiler <strong>sentetiktir</strong>; gerçek ad, fotoğraf veya kişisel veri
                içermez. Kimlik doğrulama ve yetkilendirme bu sürümde yok.
              </p>
            </BentoLayer>
          </BentoCard>

          {/* ---------- Kural paketi yelpazesi ---------- */}
          <BentoCard width={4} strong ariaLabel="Kural paketi">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrow} hud-mark`}>Kural paketi</span>
              <h2 className={styles.cardTitle}>25 aktif madde</h2>
            </BentoLayer>
            <BentoLayer depth={2}>
              <FanStack
                label="Kural kipleri"
                spread={74}
                angle={11}
                items={[
                  {
                    id: "k",
                    content: (
                      <span className={styles.fanCard}>
                        <span className={styles.fanMode}>18 K</span>
                        <span className={styles.fanLabel}>Deterministik doğrulayıcı</span>
                        <span className={styles.fanNote}>Saf fonksiyon; model çağrısı yok.</span>
                      </span>
                    ),
                  },
                  {
                    id: "v",
                    content: (
                      <span className={styles.fanCard}>
                        <span className={styles.fanMode}>4 V</span>
                        <span className={styles.fanLabel}>Görsel model</span>
                        <span className={styles.fanNote}>Motor hazır değil → değerlendirilmedi.</span>
                      </span>
                    ),
                  },
                  {
                    id: "h",
                    content: (
                      <span className={styles.fanCard}>
                        <span className={styles.fanMode}>3 H</span>
                        <span className={styles.fanLabel}>Görsel + yapı</span>
                        <span className={styles.fanNote}>Motor hazır değil → değerlendirilmedi.</span>
                      </span>
                    ),
                  },
                ]}
              />
            </BentoLayer>
          </BentoCard>
          </>
        )}

        {/* ===================== KIRILIM ===================== */}
        {tab === "kirilim" && (
          <>
          {/* ---------- Dagilim ---------- */}
          <BentoCard width={8} strong ariaLabel="Dönem ve kategori kırılımı">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrow} hud-mark`}>Dağılım</span>
              <h2 className={styles.cardTitle}>Dönem × kategori kırılımı</h2>
              <p className={styles.contractWarning}>
                <strong>Sözleşme uyarısı:</strong> dönem × kategori raporlama sözleşmesi henüz
                tanımlı değil. Bu seriler tamamen <strong>MOCK</strong>’tur, gerçek bir metriğin
                yerine geçmez ve karar için kullanılamaz.
              </p>
            </BentoLayer>
            <BentoLayer depth={2}>
              <StackedBars
                series={ADMIN_SERIES}
                groups={ADMIN_GROUPS}
                caption="Dönem başına EK-1 madde sonucu dağılımı (sentetik)"
                sourceNote="kaynak: MOCK, raporlama sözleşmesi tanımsız"
              />
            </BentoLayer>
          </BentoCard>
          </>
        )}

        {/* ===================== BAŞVURULAR ===================== */}
        {tab === "basvurular" && (
          <>
          {/* ---------- Basvuru tablosu ---------- */}
          <BentoCard width={12} strong ariaLabel="Başvurular">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrow} hud-mark`}>Başvurular</span>
              <h2 className={styles.cardTitle}>Başvuru tablosu</h2>
            </BentoLayer>

            <BentoLayer depth={1}>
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
            </BentoLayer>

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
                              <StatusBadge tone="neutral" label="Çalışmadı" glyph="○" size="sm" />
                            ) : (
                              <StatusBadge tone="info" label={row.machineStatus} glyph="•" size="sm" />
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
          </BentoCard>
          </>
        )}

        {/* ===================== YAPILANDIRMA ===================== */}
        {tab === "yapilandirma" && (
          <>
          {/* ---------- Yonetim islemleri ---------- */}
          <BentoCard width={12} strong ariaLabel="Yapılandırma işlemleri">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrow} hud-mark`}>Yönetim</span>
              <h2 className={styles.cardTitle}>Yapılandırma işlemleri</h2>
            </BentoLayer>

            <BentoLayer depth={1}>
              <RowCardList>
                {[
                  {
                    title: "Kural paketi yayımla",
                    note: "Yeni bir S1 kural paketi sürümünü etkinleştirir. Geçmiş denetim sonuçları değişmez; sonuçlar kendi paket sürümüne sabitlidir.",
                  },
                  {
                    title: "Takvim anlık görüntüsü güncelle",
                    note: "M21/M26 için tatil ve akademik pencere tanımlarını günceller. Eksik takvim tahmin edilmez; kapsam dışı tarihler “bilinmiyor” olarak işaretlenir.",
                  },
                  {
                    title: "Kullanıcı ve rol yönetimi",
                    note: "İdari yetki matrisi henüz tanımlı değil. Rol değişikliği kalıcı ve etkisi geniş bir işlem olduğu için yetki doğrulanmadan sunulmaz.",
                  },
                ].map((a) => (
                  <RowCard key={a.title} columns="1fr auto">
                    <span className={styles.actionText}>
                      <span className={styles.actionTitle}>{a.title}</span>
                      <span className={styles.actionNote}>{a.note}</span>
                    </span>
                    <Button variant="secondary" disabled>
                      Yetki doğrulanmadı
                    </Button>
                  </RowCard>
                ))}
              </RowCardList>
            </BentoLayer>

            <BentoLayer depth={1}>
              <p className={styles.contractWarning}>
                Bu işlemlerin hiçbiri bu sürümde çalışmaz: kimlik doğrulama, yetkilendirme ve ilgili
                uç noktalar yok. Butonlar sahte başarı göstermemek için devre dışı bırakılmıştır.
              </p>
            </BentoLayer>
          </BentoCard>
          </>
        )}
      </BentoGrid>
    </div>
  );
}
