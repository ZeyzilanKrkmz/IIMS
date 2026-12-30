import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./DocumentStack.module.css";
import { Button } from "./Button";
import { StatusBadge } from "./StatusBadge";
import { docStatus } from "@/lib/status";
import type { DocumentCard } from "@/mock/workflow";

export interface DocumentStackProps {
  documents: DocumentCard[];
  /** Kartin birincil eylemi. Gercek bir backend islemi YOKTUR (demo). */
  onAction?: (doc: DocumentCard) => void;
}

/**
 * Katmanli belge destesi (docs/DESIGN.md s.8 + s.10).
 * - Otomatik dongu YOK; yalnizca kullanicinin onceki/sonraki eylemi ile doner.
 * - Klavye: kontrol butonlari + ok tuslari.
 * - Tum belgeler ayrica erisilebilir liste olarak sunulur.
 */
export function DocumentStack({ documents, onAction }: DocumentStackProps) {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const count = documents.length;

  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);

  if (count === 0) return null;

  const active = documents[index];

  return (
    <div className={styles.wrap}>
      <div
        className={styles.stage}
        role="group"
        aria-roledescription="belge destesi"
        aria-label="Belgeleriniz"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(-1);
          }
        }}
      >
        {documents.map((doc, i) => {
          // Aktif karta gore katman sirasi (0 = on yuz).
          const depth = (i - index + count) % count;
          const hidden = depth > 2;
          const status = docStatus(doc.state);

          return (
            <motion.article
              key={doc.id}
              className={`${styles.card} ${depth === 0 ? styles.cardFront : ""}`}
              aria-hidden={depth !== 0}
              initial={false}
              animate={{
                y: depth * 14,
                scale: 1 - depth * 0.05,
                rotateX: reduced ? 0 : depth * -3,
                opacity: hidden ? 0 : 1,
                zIndex: count - depth,
              }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 260, damping: 28, mass: 0.9 }
              }
              style={{ pointerEvents: depth === 0 ? "auto" : "none" }}
            >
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
            </motion.article>
          );
        })}
      </div>

      <div className={styles.controls}>
        <Button size="sm" variant="ghost" onClick={() => go(-1)} aria-label="Önceki belge">
          ← Önceki
        </Button>
        <Button size="sm" variant="ghost" onClick={() => go(1)} aria-label="Sonraki belge">
          Sonraki →
        </Button>
        <span className={styles.counter} aria-live="polite">
          {index + 1} / {count} — {active.shortName}
        </span>
      </div>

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
