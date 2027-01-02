import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "motion/react";
import styles from "./CommissionReview.module.css";
import { Section, EmptyState } from "@/components/Section";
import { Card, CardHeader, CardTitle } from "@/components/Card";
import { Button } from "@/components/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { VersionStack } from "@/components/VersionStack";
import { GlassPanel } from "@/components/Glass";
import { LiveDot } from "@/components/LiveDot";
import { IconMorph } from "@/components/IconMorph";
import { IconCopy, IconCheck } from "@/components/icons";
import { ruleStatus, modeLabel } from "@/lib/status";
import { resolveTab } from "@/lib/panelTabs";
import { useAuditLedger } from "@/lib/useAuditLedger";
import { ApiError } from "@/lib/api";
import { metaFor, summarize } from "@/mock/audit";
import { COMMISSION_CONTEXT, EK1_REVISIONS } from "@/mock/workflow";
import { SCHEMATIC_REGIONS, SCHEMATIC_PAGES, regionFor } from "@/mock/schematic";
import type { RuleResultDTO } from "@/types/audit";

type StatusFilter = "all" | "fail" | "review" | "notEvaluated";

/**
 * Komisyon - Belge Inceleme (docs/DESIGN.md s.7.2).
 *
 * Invariantlar:
 * - Gosterilen revizyon ile kural sonucu AYNI kayda aittir; kaydi olmayan
 *   revizyon icin baska bir revizyonun sonucu GOSTERILMEZ.
 * - PASS / FAIL / NEEDS_REVIEW / NOT_EVALUATED ayri durumlardir; eksik kanit
 *   PASS'e cevrilmez.
 * - AI bulgusu ile komisyonun ORTAK karari ayri alanlardir.
 */
export function CommissionReview() {
  const [revisionId, setRevisionId] = useState(EK1_REVISIONS[0].id);
  const [selectedRule, setSelectedRule] = useState<string>("BR-EK1-004");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [modeFilter, setModeFilter] = useState<"all" | "K" | "V" | "H">("all");
  // Calistirma kimligini panoya kopyalama: denetim izi icin gercek bir ihtiyac.
  const [copied, setCopied] = useState(false);

  const revision = EK1_REVISIONS.find((r) => r.id === revisionId)!;
  // Gercek backend'den bu revizyonun fixture'i icin ledger. fixture null ise
  // sorgu calismaz ve ledger undefined kalir (bu revizyon icin kayit yok).
  const query = useAuditLedger(revision.fixture, `audit-${revision.id}`);
  const ledger = query.data ?? null;
  const loading = query.isLoading && revision.fixture !== null;
  const fetchError = query.isError ? (query.error as ApiError) : null;

  const rows: RuleResultDTO[] = useMemo(() => {
    if (!ledger) return [];
    return ledger.results.filter((r) => {
      if (modeFilter !== "all" && r.mode !== modeFilter) return false;
      if (statusFilter === "fail") return r.decision === "FAIL";
      if (statusFilter === "review") return r.disposition === "NEEDS_REVIEW";
      if (statusFilter === "notEvaluated") return r.disposition === "NOT_EVALUATED";
      return true;
    });
  }, [ledger, modeFilter, statusFilter]);

  const current = ledger?.results.find((r) => r.rule_code === selectedRule) ?? null;
  const currentMeta = metaFor(selectedRule);
  const currentRegion = regionFor(selectedRule);
  const summary = ledger ? summarize(ledger) : null;

  async function copyRunId(runId: string) {
    try {
      await navigator.clipboard.writeText(runId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Pano erisimi reddedildiyse SAHTE basari gosterilmez.
      setCopied(false);
    }
  }

  function selectRule(code: string) {
    setSelectedRule(code);
    const region = regionFor(code);
    if (region) setPage(region.page);
  }

  /*
   * Etkin sekme adresten gelir (/commission/karar). Bilinmeyen parca ILK
   * sekmeye duser.
   */
  const { tab: tabParam } = useParams();
  const tab = resolveTab("/commission", tabParam);

  return (
    <>
      <GlassPanel strong as="header" className={styles.head}>
        {/*
          * Sayfa basligini uygulama kabugu (AppShell) <h1> olarak verir; burada
          * ikinci bir <h1> ACILMAZ. Bu bolum yalnizca incelenen kaydin baglamini
          * tasir.
          */}
        <div>
          <div className={styles.contextRow}>
            <span className={styles.ctx}>
              <span className={styles.ctxLabel}>Başvuru</span>
              <span className={styles.ctxValue}>{COMMISSION_CONTEXT.applicationRef}</span>
            </span>
            <span className={styles.ctx}>
              <span className={styles.ctxLabel}>Öğrenci</span>
              <span className={styles.ctxValue}>{COMMISSION_CONTEXT.studentRef}</span>
            </span>
            <span className={styles.ctx}>
              <span className={styles.ctxLabel}>Firma</span>
              <span className={styles.ctxValue}>{COMMISSION_CONTEXT.orgRef}</span>
            </span>
            <span className={styles.ctx}>
              <span className={styles.ctxLabel}>Dönem</span>
              <span className={styles.ctxValue}>{COMMISSION_CONTEXT.term}</span>
            </span>
            <LiveDot state="busy" label="komisyon incelemesi sürüyor" showLabel />
          </div>
        </div>
      </GlassPanel>

      {/* ===================== MADDELER ===================== */}
      {tab === "maddeler" && (
        <>
      <Section eyebrow="Kayıt" title="Hangi revizyonu inceliyorsunuz?" id="revision">
        <VersionStack
          revisions={EK1_REVISIONS}
          selectedId={revisionId}
          onSelect={(id) => setRevisionId(id)}
        />
      </Section>

      {revision.fixture === null ? (
        <Section eyebrow="Denetim" title="Madde sonuçları" id="results-empty">
          <EmptyState title="Bu revizyon için makine denetim kaydı yok">
            <p>
              <strong>{revision.label}</strong> için saklanmış bir denetim kaydı bulunmuyor. Başka
              bir revizyonun sonuçları burada gösterilmez: görüntülenen revizyon ile madde
              sonuçları aynı kayda ait olmak zorundadır.
            </p>
          </EmptyState>
        </Section>
      ) : loading ? (
        <Section eyebrow="Denetim" title="Madde sonuçları" id="results-loading">
          <EmptyState title="Makine denetimi sonucu yükleniyor">
            <p>
              <strong>{revision.label}</strong> için denetim ledger'ı sunucudan alınıyor. Sonuç
              gelene kadar hiçbir madde durumu gösterilmez (boş alan “uygun” anlamına gelmez).
            </p>
          </EmptyState>
        </Section>
      ) : fetchError ? (
        <Section eyebrow="Denetim" title="Madde sonuçları" id="results-error">
          <EmptyState title="Sonuç alınamadı">
            <p>
              Sunucudan denetim sonucu alınamadı
              {fetchError.reasonCode ? ` (${fetchError.reasonCode})` : ""}. Bu, maddelerin uygun
              olduğu anlamına gelmez; yalnızca sonucun şu an okunamadığını gösterir. Backend'in
              çalıştığından emin olup tekrar deneyin.
            </p>
            <Button variant="secondary" onClick={() => query.refetch()}>
              Tekrar dene
            </Button>
          </EmptyState>
        </Section>
      ) : !ledger ? null : (
        <Section
          eyebrow="Denetim"
          title="Belge ve madde sonuçları"
          aside={
            <span className={styles.runMeta}>
              <span>
                Kural paketi <strong>{ledger.rule_pack_version}</strong> · durum{" "}
                <strong>{ledger.status}</strong>
              </span>
              <button
                type="button"
                className={styles.copyBtn}
                onClick={() => copyRunId(ledger.run_id)}
                aria-label={`Çalıştırma kimliğini kopyala: ${ledger.run_id}`}
              >
                <code>{ledger.run_id}</code>
                <IconMorph
                  state={copied ? "done" : "idle"}
                  icons={{
                    idle: <IconCopy width={15} height={15} />,
                    done: <IconCheck width={15} height={15} />,
                  }}
                  label={copied ? "Kopyalandı" : "Kopyala"}
                />
              </button>
            </span>
          }
          id="results"
        >
          <div className={styles.panes}>
            {/* --- Sol: sematik belge --- */}
            <div className={styles.pane}>
              <div className={styles.paneHead}>
                <h3 className={styles.paneTitle}>Belge alanı</h3>
                <div className={styles.pageBar}>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    aria-label="Önceki sayfa"
                  >
                    ←
                  </Button>
                  <span className={styles.pageInfo}>
                    Sayfa {page} / {SCHEMATIC_PAGES.length}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPage((p) => Math.min(SCHEMATIC_PAGES.length, p + 1))}
                    disabled={page === SCHEMATIC_PAGES.length}
                    aria-label="Sonraki sayfa"
                  >
                    →
                  </Button>
                </div>
              </div>

              <p className={styles.docNotice}>
                Bu bir <strong>şematik alan haritasıdır</strong>, gerçek PDF görüntüsü değildir.
                Gerçek belge yükleme ve render katmanı bu sürümde yok; aşağıdaki kutular yalnızca
                seçili maddenin formda hangi alana denk geldiğini gösterir ve hiçbir gerçek değer
                içermez.
              </p>

              <div
                className={styles.sheet}
                role="img"
                aria-label={`EK-1 formu şematik alan haritası, sayfa ${page}. Seçili alan: ${
                  currentRegion && currentRegion.page === page ? currentRegion.label : "yok"
                }.`}
              >
                {SCHEMATIC_REGIONS.filter((r) => r.page === page).map((r) => (
                  <span
                    key={r.ruleCode}
                    className={`${styles.region} ${
                      r.ruleCode === selectedRule ? styles.regionSelected : ""
                    }`}
                    style={{
                      left: `${r.x}%`,
                      top: `${r.y}%`,
                      width: `${r.w}%`,
                      height: `${r.h}%`,
                    }}
                  >
                    {r.label}
                  </span>
                ))}
              </div>
            </div>

            {/* --- Sag: madde listesi --- */}
            <div className={styles.pane}>
              <div className={styles.paneHead}>
                <h3 className={styles.paneTitle}>Maddeler ({rows.length})</h3>
              </div>

              <div className={styles.filters}>
                <span className={styles.filterLabel}>Durum:</span>
                {(
                  [
                    ["all", "Hepsi"],
                    ["fail", "Uygun değil"],
                    ["review", "İnceleme"],
                    ["notEvaluated", "Değerlendirilmedi"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`${styles.chip} ${statusFilter === key ? styles.chipOn : ""}`}
                    onClick={() => setStatusFilter(key)}
                    aria-pressed={statusFilter === key}
                  >
                    {statusFilter === key && (
                      <motion.span
                        layoutId="chip-status"
                        className={styles.chipGlow}
                        aria-hidden="true"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <span className={styles.chipText}>{label}</span>
                  </button>
                ))}
              </div>

              <div className={styles.filters}>
                <span className={styles.filterLabel}>Mod:</span>
                {(["all", "K", "V", "H"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`${styles.chip} ${modeFilter === m ? styles.chipOn : ""}`}
                    onClick={() => setModeFilter(m)}
                    aria-pressed={modeFilter === m}
                  >
                    {modeFilter === m && (
                      <motion.span
                        layoutId="chip-mode"
                        className={styles.chipGlow}
                        aria-hidden="true"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <span className={styles.chipText}>{m === "all" ? "Hepsi" : m}</span>
                  </button>
                ))}
              </div>

              {rows.length === 0 ? (
                <EmptyState title="Bu filtreyle madde yok">
                  Seçtiğiniz durum/mod birleşimine uyan madde bulunmuyor. Filtreyi genişletin.
                </EmptyState>
              ) : (
                <div className={styles.ruleList} role="list" aria-label="Madde sonuçları">
                  {rows.map((r) => {
                    const meta = metaFor(r.rule_code);
                    const status = ruleStatus(r.disposition, r.decision);
                    return (
                      <button
                        key={r.rule_code}
                        type="button"
                        role="listitem"
                        className={`${styles.ruleRow} ${
                          r.rule_code === selectedRule ? styles.ruleRowSelected : ""
                        }`}
                        onClick={() => selectRule(r.rule_code)}
                        aria-current={r.rule_code === selectedRule ? "true" : undefined}
                      >
                        <span className={styles.ruleCode}>M{meta?.matter_no ?? "?"}</span>
                        <span className={styles.ruleTitle}>
                          {meta?.title ?? r.rule_code}
                          <span className={styles.ruleMode}>{modeLabel(r.mode)}</span>
                        </span>
                        <StatusBadge
                          tone={status.tone}
                          label={status.label}
                          glyph={status.glyph}
                          size="sm"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* --- Secili madde detayi --- */}
          {current && currentMeta && (
            <Card accent>
              <div className={styles.detail}>
                <CardHeader>
                  <CardTitle subtitle={`${current.rule_code} · ${modeLabel(current.mode)}`}>
                    M{currentMeta.matter_no} — {currentMeta.title}
                  </CardTitle>
                  {(() => {
                    const s = ruleStatus(current.disposition, current.decision);
                    return <StatusBadge tone={s.tone} label={s.label} glyph={s.glyph} />;
                  })()}
                </CardHeader>

                <div className={styles.detailGrid}>
                  <div className={styles.detailCell}>
                    <span className={styles.detailLabel}>Disposition</span>
                    <span className={styles.detailValue}>{current.disposition}</span>
                  </div>
                  <div className={styles.detailCell}>
                    <span className={styles.detailLabel}>Binary karar</span>
                    <span className={styles.detailValue}>
                      {current.decision ?? "yok (null)"}
                    </span>
                  </div>
                  <div className={styles.detailCell}>
                    <span className={styles.detailLabel}>Reason kodu</span>
                    <span className={styles.detailValue}>{current.reason_code}</span>
                  </div>
                  <div className={styles.detailCell}>
                    <span className={styles.detailLabel}>Katalog sürümü</span>
                    <span className={styles.detailValue}>{current.reason_version}</span>
                  </div>
                </div>

                <p className={styles.reason}>
                  {current.safe_explanation ?? "Bu madde için açıklama kaydı yok."}
                </p>

                <div>
                  <span className={styles.detailLabel}>Kanıt</span>
                  {current.evidence_ref_ids.length > 0 ? (
                    <p>
                      {current.evidence_ref_ids.map((id) => (
                        <span key={id} className={styles.code}>
                          {id}
                        </span>
                      ))}{" "}
                      {currentRegion ? (
                        <span className={styles.pageInfo}>
                          → sayfa {currentRegion.page}, “{currentRegion.label}” alanı
                        </span>
                      ) : (
                        <span className={styles.noEvidence}>
                          — şematik haritada karşılığı tanımlı değil
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className={styles.noEvidence}>
                      Bu madde için kanıt referansı yok. Kural çalışmadığı için vurgulanacak bir
                      alan da yok.
                    </p>
                  )}
                </div>
              </div>
            </Card>
          )}

        </Section>
      )}
        </>
      )}

      {/* ===================== KARAR ===================== */}
      {tab === "karar" && (
        <Section eyebrow="Karar" title="Makine bulgusu ve komisyon kararı" id="decision">
          {/*
            Bu blok eskiden denetim bolumunun ICINDE, `ledger` kontrolunun
            altindaydi. Kendi sekmesine tasininca o koruma kayboldu ve kayit
            yokken cokerdi. Kayit yoksa sayi uydurmak yerine durum acikca
            yazilir.
          */}
          {!ledger ? (
            <EmptyState title="Bu revizyon için makine denetim kaydı yok">
              <p>
                Gösterilecek bir makine bulgusu bulunmuyor. Bu, maddelerin uygun olduğu anlamına
                GELMEZ; yalnızca saklanmış bir çalıştırma kaydı yok. Komisyon kararı her hâlükârda
                makine sonucundan ayrı bir kayıttır.
              </p>
            </EmptyState>
          ) : (
            /* AI bulgusu (makine) ve komisyon ortak karari (insan) yan yana */
            <div className={styles.decisionSplit}>
          <Card>
            <CardHeader>
              <CardTitle subtitle="Makine sonucu — karar değildir">AI denetim bulgusu</CardTitle>
            </CardHeader>
            {summary && (
              <div className={styles.machineList}>
                <div className={styles.machineRow}>
                  <span>Uygun (DECIDED/PASS)</span>
                  <span className={styles.machineValue}>{summary.pass}</span>
                </div>
                <div className={styles.machineRow}>
                  <span>Uygun değil (DECIDED/FAIL)</span>
                  <span className={styles.machineValue}>{summary.fail}</span>
                </div>
                <div className={styles.machineRow}>
                  <span>İnceleme gerekli (NEEDS_REVIEW)</span>
                  <span className={styles.machineValue}>{summary.review}</span>
                </div>
                <div className={styles.machineRow}>
                  <span>Değerlendirilmedi (NOT_EVALUATED)</span>
                  <span className={styles.machineValue}>{summary.notEvaluated}</span>
                </div>
                <div className={styles.machineRow}>
                  <span>Toplam aktif madde</span>
                  <span className={styles.machineValue}>{summary.total}</span>
                </div>
              </div>
            )}
            <p className={styles.proposalNote}>
              Çalıştırma durumu <strong>{ledger.status}</strong>: 4 V ve 3 H maddesi için görsel
              motor olmadığından değerlendirme yapılmadı. Bu satırlar “uygun” sayılamaz.
            </p>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle subtitle="İnsan kararı — ayrı kayıt">Komisyon ortak kararı</CardTitle>
            </CardHeader>
            <p className={styles.proposalNote}>
              Bu alan <strong>taslaktır</strong>. Komisyonun resmi karar yetkisi, karar geçişleri
              ve kayıt uç noktası doğrulanmadığı için buradan resmi kabul/ret verilemez. Elinizde
              yalnızca <strong>ortak</strong> komisyon sonucu olduğu için üyelerin bağımsız oyları
              varsayılmaz.
            </p>
            <div className={styles.machineList}>
              <div className={styles.machineRow}>
                <span>Mevcut insan kararı</span>
                <StatusBadge tone="neutral" label="Kayıt yok" glyph="○" size="sm" />
              </div>
            </div>
            <Button variant="secondary" disabled>
              Ortak kararı kaydet (uç nokta yok)
            </Button>
          </Card>
        </div>
          )}
        </Section>
      )}

      {/* ===================== KAPSAM ===================== */}
      {tab === "kapsam" && (
      <Section eyebrow="Kapsam" title="Bu ekranda ne yok?" id="scope">
        <Card flat>
          <ul className={styles.machineList}>
            <li className={styles.machineRow}>
              <span>Gerçek PDF görüntüsü ve sayfa/bölge kanıt kırpması</span>
              <StatusBadge tone="neutral" label="Yok" glyph="○" size="sm" />
            </li>
            <li className={styles.machineRow}>
              <span>V/H maddeleri için görsel model çıkarımı</span>
              <StatusBadge tone="neutral" label="Yok" glyph="○" size="sm" />
            </li>
            <li className={styles.machineRow}>
              <span>Kimlik doğrulama ve kaynak düzeyinde yetkilendirme</span>
              <StatusBadge tone="error" label="Yok (dev-only)" glyph="✕" size="sm" />
            </li>
            <li className={styles.machineRow}>
              <span>Resmi karar geçişi ve arşivleme</span>
              <StatusBadge tone="neutral" label="Yok" glyph="○" size="sm" />
            </li>
          </ul>
        </Card>
      </Section>
      )}
    </>
  );
}
