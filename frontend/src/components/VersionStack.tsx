import styles from "./VersionStack.module.css";
import type { RevisionEntry } from "@/mock/workflow";

export interface VersionStackProps {
  revisions: RevisionEntry[];
  selectedId: string;
  onSelect: (id: string) => void;
}

/**
 * Aktif/gecmis revizyon destesi (docs/DESIGN.md s.8).
 * Secim hangi audit kaydinin gosterildigini belirler; audit kaydi olmayan bir
 * revizyon acikca "denetim kaydi yok" olarak bildirilir (uydurma sonuc yok).
 */
export function VersionStack({ revisions, selectedId, onSelect }: VersionStackProps) {
  return (
    <div className={styles.wrap}>
      <ul className={styles.list}>
        {revisions.map((rev) => {
          const selected = rev.id === selectedId;
          return (
            <li key={rev.id}>
              <button
                type="button"
                className={`${styles.item} ${selected ? styles.selected : ""}`}
                onClick={() => onSelect(rev.id)}
                aria-current={selected ? "true" : undefined}
              >
                <span>
                  <span className={styles.label}>{rev.label}</span>
                  <span className={styles.meta}>Yüklendi: {rev.uploadedAt}</span>
                </span>
                <span className={styles.right}>
                  {rev.active && <span className={styles.activeTag}>Güncel</span>}
                  {rev.fixture === null && <span className={styles.noRun}>denetim kaydı yok</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
