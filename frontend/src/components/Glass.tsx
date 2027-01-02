import type { ElementType, ReactNode } from "react";
import styles from "./Glass.module.css";

export interface GlassPanelProps {
  children: ReactNode;
  /** Koyu murekkep zemin uzerinde kullanilacaksa. */
  ink?: boolean;
  /**
   * Metin tasiyan yuzeyler icin daha opak dolgu. Kritik metin ince camin
   * uzerine konmaz (DESIGN s.9.18 okunurluk).
   */
  strong?: boolean;
  /** Daha dusuk bulaniklik (kucuk rozetler, serit ogeleri). */
  sm?: boolean;
  as?: ElementType;
  className?: string;
}

/**
 * Liquid Glass yuzey. Renk getirmez; yalnizca mevcut token'larin saydam
 * varyantlarini ve isigi yakalayan ince ic kenarligi uygular.
 */
export function GlassPanel({
  children,
  ink = false,
  strong = false,
  sm = false,
  as: Tag = "div",
  className,
}: GlassPanelProps) {
  const classes = [styles.glass];
  if (ink) classes.push(styles.ink);
  if (strong) classes.push(styles.strong);
  if (sm) classes.push(styles.sm);
  if (className) classes.push(className);
  return <Tag className={classes.join(" ")}>{children}</Tag>;
}
