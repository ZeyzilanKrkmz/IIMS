/*
 * Komisyon - Belge Inceleme (DESIGN 7.2).
 * PDF alani + madde sonuclari birlikte. Durumlar ayrik: PASS/FAIL/NEEDS_REVIEW/
 * NOT_EVALUATED. AI bulgusu ve komisyonun ORTAK karari AYRI alanlar.
 * Yogunluk: kompakt. Veri TanStack Query ile (su an MOCK, acikca isaretli).
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DemoBanner } from "../components/DemoBanner";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { StatusBadge, ruleBadge } from "../components/StatusBadge";
import { VersionStack } from "../components/VersionStack";
import { fetchAuditResults, IS_MOCK } from "../api/client";
import { RULE_TITLES, MOCK_REVISIONS, type RuleResultDTO } from "../mock/audit";

const ACTIVE_REVISION =
  MOCK_REVISIONS.find((r) => r.active) ?? MOCK_REVISIONS[0];

export function CommissionReview() {
  // Secili revizyon gosterilen audit kaydini belirler (DESIGN 7.2).
  const [runId, setRunId] = useState(ACTIVE_REVISION.runId);
  const { data, isPending, isError } = useQuery({
    queryKey: ["audit", runId],
    queryFn: () => fetchAuditResults(runId),
  });
  const [selected, setSelected] = useState<string | null>(null);

  const results = data?.results ?? [];
  const current = results.find((r) => r.rule_code === selected) ?? null;
  const selectedRev =
    MOCK_REVISIONS.find((r) => r.runId === runId) ?? ACTIVE_REVISION;

  return (
    <div className="screen screen--commission">
      <DemoBanner note="Audit sonuçları sentetik; V/H kuralları backend'de henüz NOT_EVALUATED." />

      <header className="screen__head screen__head--compact">
        <p className="screen__eyebrow">
          Başvuru #DEMO-2026-0042 - EK-1 revizyon {selectedRev.label}
        </p>
        <h1 className="screen__title screen__title--sm">Belge inceleme</h1>
        <VersionStack
          revisions={MOCK_REVISIONS}
          selectedRunId={runId}
          onSelect={(id) => {
            setRunId(id);
            setSelected(null);
          }}
        />
        {data && (
          <p className="screen__lead">
            Görüntülenen kayıt <code>{data.run_id}</code> - kural paketi{" "}
            <code>{data.rule_pack_version}</code> - run durumu{" "}
            <strong>{data.status}</strong>
            {IS_MOCK && <span className="tag-mock"> MOCK</span>}
          </p>
        )}
      </header>

      <div className="review">
        {/* PDF alani (gercek PDF YOK - placeholder, DESIGN 7.2/12). */}
        <section className="review__pdf" aria-label="Belge önizleme">
          <div className="pdf-ph">
            <p className="pdf-ph__title">PDF önizleme alanı</p>
            <p className="pdf-ph__note">
              Gerçek belge yükleme/render henüz bağlanmadı. Seçili maddenin kanıtı
              varsa burada ilgili sayfa/bölge vurgulanacak.
            </p>
            {current && (
              <div className="pdf-ph__evidence">
                {current.evidence_ref_ids.length > 0 ? (
                  <>
                    <span className="pdf-ph__evidence-h">Seçili madde kanıtı:</span>
                    <ul>
                      {current.evidence_ref_ids.map((id) => (
                        <li key={id}>
                          <code>{id}</code>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <span className="pdf-ph__evidence-h">
                    Bu madde için kanıt referansı yok.
                  </span>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Madde sonuclari (AI bulgusu). */}
        <section className="review__rules" aria-labelledby="rules-h">
          <h2 id="rules-h" className="screen__h2">
            AI madde bulguları
          </h2>

          {isPending && <RuleSkeleton />}
          {isError && (
            <Card>
              <p>Audit sonucu alınamadı. Lütfen tekrar deneyin.</p>
            </Card>
          )}

          {data && (
            <ul className="rule-list">
              {results.map((res) => (
                <RuleRow
                  key={res.rule_code}
                  res={res}
                  selected={res.rule_code === selected}
                  onSelect={() => setSelected(res.rule_code)}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Komisyon ORTAK karari - AI bulgusundan ayri (DESIGN 7.2). */}
      <section className="joint" aria-labelledby="joint-h">
        <h2 id="joint-h" className="screen__h2">
          Komisyon ortak kararı
        </h2>
        <Card>
          <p className="joint__note">
            Bu alan AI bulgusundan ayrıdır ve komisyonun <strong>ortak</strong>{" "}
            değerlendirmesini taşır. Yetki ve durum geçişi doğrulanmadığından
            karar işlemleri burada <strong>öneri/mock</strong>'tur; sunucuya
            işlenmez.
          </p>
          <div className="joint__actions">
            <Button variant="primary" disabled>
              Onayla (yetki yok)
            </Button>
            <Button variant="destructive" disabled>
              Reddet (yetki yok)
            </Button>
          </div>
        </Card>
      </section>
    </div>
  );
}

function RuleRow({
  res,
  selected,
  onSelect,
}: {
  res: RuleResultDTO;
  selected: boolean;
  onSelect: () => void;
}) {
  const badge = ruleBadge(res.disposition, res.decision);
  const title = RULE_TITLES[res.rule_code] ?? res.rule_code;
  return (
    <li>
      <button
        type="button"
        className={`rule-row${selected ? " rule-row--selected" : ""}`}
        aria-pressed={selected}
        onClick={onSelect}
      >
        <span className="rule-row__mode" data-mode={res.mode}>
          {res.mode}
        </span>
        <span className="rule-row__title">
          <span className="rule-row__name">{title}</span>
          <span className="rule-row__code">{res.rule_code}</span>
          {res.safe_explanation && (
            <span className="rule-row__exp">{res.safe_explanation}</span>
          )}
        </span>
        <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
      </button>
    </li>
  );
}

function RuleSkeleton() {
  return (
    <ul className="rule-list" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i} className="rule-row rule-row--skeleton">
          <span className="skeleton skeleton--sq" />
          <span className="skeleton skeleton--line" />
          <span className="skeleton skeleton--pill" />
        </li>
      ))}
    </ul>
  );
}
