/*
 * VersionStack (DESIGN 8): aktif/geçmiş belge sürümü, tarih, ilişkili audit.
 * Güncel sürüm açıkça işaretli. Seçim, gösterilen kural sonucunu belirler
 * (DESIGN 7.2: görüntülenen revizyon ile sonuç aynı kayda ait olmalı).
 * Katmanlı/kompakt liste; kritik bilgi destenin arkasına saklanmaz.
 */
import type { DocRevision } from "../mock/audit";

interface VersionStackProps {
  revisions: readonly DocRevision[];
  selectedRunId: string;
  onSelect: (runId: string) => void;
}

export function VersionStack({ revisions, selectedRunId, onSelect }: VersionStackProps) {
  return (
    <div className="vstack" role="group" aria-label="Belge sürümü seçimi">
      <span className="vstack__label">Sürüm:</span>
      <ul className="vstack__list">
        {revisions.map((rev) => {
          const selected = rev.runId === selectedRunId;
          return (
            <li key={rev.runId}>
              <button
                type="button"
                className={`vstack__item${selected ? " vstack__item--selected" : ""}`}
                aria-pressed={selected}
                onClick={() => onSelect(rev.runId)}
              >
                <span className="vstack__rev">{rev.label}</span>
                {rev.active && <span className="vstack__active">aktif</span>}
                <span className="vstack__date">{rev.uploadedAt}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
