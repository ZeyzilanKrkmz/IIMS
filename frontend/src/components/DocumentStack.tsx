import styles from "./DocumentStack.module.css";
import { Button } from "./Button";
import { CardSwap } from "./CardSwap";
import { StatusBadge } from "./StatusBadge";
import { docStatus } from "@/lib/status";
import type { DocumentCard } from "@/mock/workflow";

export interface DocumentStackProps {
  documents: DocumentCard[];
  /** Kartin birincil eylemi. Gercek bir backend islemi YOKTUR (demo). */
  onAction?: (doc: DocumentCard) => void;
}

/**
 * Katmanli belge destesi (docs/DESIGN.md s.8).
 *
 * Gecis/fizik mekanizmasi genel `CardSwap` bileseninden gelir; burada yalnizca
 * BELGE icerigi ve liste alternatifi tanimlanir.
 *
 * - Otomatik dongu YOK.
 * - Klavye: kontrol butonlari + ok tuslari; ayrica surukleme.
 * - Tum belgeler her zaman erisilebilir liste olarak da sunulur, boylece
 *   kritik bilgi destenin arkasinda kalmaz.
 */
export function DocumentStack({ documents, onAction }: DocumentStackProps) {
  if (documents.length === 0) return null;

  return (
    <div className={styles.wrap}>
      <CardSwap
        items={documents}
        getKey={(doc) => doc.id}
        label="Belgeleriniz"
        ariaRoleDescription="belge destesi"
        depth="deep"
        draggable
        prevLabel="Önceki"
        nextLabel="Sonraki"
        prevAriaLabel="Önceki belge"
        nextAriaLabel="Sonraki belge"
        caption={(doc, i, count) => `${i + 1} / ${count} — ${doc.shortName}`}
        renderCard={(doc) => {
          const status = docStatus(doc.state);
          return (
            <>
              <h3 className={styles.docName}>{doc.name}</h3>
              <div className={styles.row}>
                <StatusBadge tone={status.tone} label={status.label} glyph={status.glyph} size="sm" />
                <span className={styles.rev}>{doc.revision ?? "revizyon yok"}</span>
              </div>
              <p className={styles.lastAction}>{doc.lastAction}</p>
              {!doc.rulesConfirmed && (
                <p className={styles.ruleNote}>
                  Bu belge türü için resmi denetim kuralları henüz tanımlı değil; otomatik madde
                  değerlendirmesi yapılmaz.
                </p>
              )}
              <div className={styles.cardFoot}>
                {doc.action ? (
                  <Button size="sm" variant="secondary" onClick={() => onAction?.(doc)}>
                    {doc.action}
                  </Button>
                ) : (
                  <span className={styles.rev}>Şu an yapılacak işlem yok</span>
                )}
              </div>
            </>
          );
        }}
      />

      <details className={styles.details}>
        <summary className={styles.summary}>Tüm belgeleri liste olarak göster</summary>
        <ul className={styles.list}>
          {documents.map((doc) => {
            const status = docStatus(doc.state);
            return (
              <li key={doc.id} className={styles.listItem}>
                <span className={styles.listName}>{doc.name}</span>
                <StatusBadge tone={status.tone} label={status.label} glyph={status.glyph} size="sm" />
                <span className={styles.rev}>{doc.revision ?? "revizyon yok"}</span>
                <span>{doc.lastAction}</span>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}
