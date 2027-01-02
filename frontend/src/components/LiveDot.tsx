import { motion, useReducedMotion } from "motion/react";
import styles from "./LiveDot.module.css";

export type LiveState = "live" | "busy" | "off";

export interface LiveDotProps {
  state?: LiveState;
  /** Durumun METIN karsiligi - zorunlu: renk tek gosterge olamaz (s.9.8). */
  label: string;
  /** Etiketi gorsel olarak da goster; false ise yalnizca ekran okuyucuya. */
  showLabel?: boolean;
}

/**
 * Canli/aktif durum noktasi: etrafinda surekli nefes alan (scale + opacity)
 * yumusak bir isik halesi.
 *
 * Hale yalnizca `live` durumunda nefes alir - "canli" olmayan bir sey canli
 * gibi parlamaz. `prefers-reduced-motion` altinda hale tamamen kalkar; nokta
 * ve metin etiketi kalir, yani bilgi kaybolmaz.
 */
export function LiveDot({ state = "live", label, showLabel = true }: LiveDotProps) {
  const reduced = useReducedMotion();
  const breathing = state === "live" && !reduced;

  return (
    <span className={`${styles.wrap} ${styles[state]}`}>
      <span className={styles.dot}>
        {breathing && (
          <motion.span
            className={styles.halo}
            aria-hidden="true"
            animate={{ scale: [1, 1.9, 1], opacity: [0.35, 0, 0.35] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
          />
        )}
      </span>
      <span className={showLabel ? styles.label : "sr-only"}>{label}</span>
    </span>
  );
}
