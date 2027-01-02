import styles from "./StatusBadge.module.css";
import type { Tone } from "@/lib/status";

export interface StatusBadgeProps {
  tone: Tone;
  label: string;
  glyph: string;
  size?: "sm" | "md";
  onInk?: boolean;
  /** Ek baglam metni (ornegin madde modu). */
  title?: string;
}

/**
 * Semantik durum rozeti (docs/DESIGN.md s.8).
 * Anlam metinde tasinir; glyph dekoratiftir ve aria-hidden'dir.
 */
export function StatusBadge({ tone, label, glyph, size = "md", onInk, title }: StatusBadgeProps) {
  const classes = [styles.badge, styles[tone]];
  if (size === "sm") classes.push(styles.sm);
  if (onInk) classes.push(styles.onInk);
  return (
    <span className={classes.join(" ")} title={title}>
      <span className={styles.glyph} aria-hidden="true">
        <span>{glyph}</span>
      </span>
      {label}
    </span>
  );
}
