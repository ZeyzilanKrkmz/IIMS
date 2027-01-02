import type { ReactNode } from "react";
import styles from "./Ribbon.module.css";

export interface RibbonProps {
  children: ReactNode;
  /** Koyu zemin uzerinde kullanilacaksa ters varyant. */
  onInk?: boolean;
}

/**
 * Afis temali kurdele etiket. Yalnizca gorsel bir aksandir; tasidigi metin
 * gercek baglam bilgisidir (dekoratif/anlamsiz etiket kullanilmaz).
 */
export function Ribbon({ children, onInk = false }: RibbonProps) {
  return (
    <span className={`${styles.ribbon} ${onInk ? styles.onInk : ""}`}>
      <span className={styles.star} aria-hidden="true">
        ★
      </span>
      {children}
    </span>
  );
}
