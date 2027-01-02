import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SPRING_SNAPPY, springFor } from "@/lib/motion";

export interface IconMorphProps {
  /** Hangi durumun gosterildigi. */
  state: string;
  /** Durum -> ikon. */
  icons: Record<string, ReactNode>;
  /**
   * Durumun METIN karsiligi. Ikon tek basina anlam tasimaz (s.2, s.9.8);
   * bu metin ekran okuyucuya ve gerekirse goze sunulur.
   */
  label: string;
  showLabel?: boolean;
  /** Donus yonu/aci (derece). */
  turn?: number;
}

/**
 * Iki (veya daha fazla) durum arasinda gecerken ikonlar aniden degismek yerine
 * DONEREK ve OLCEKLENEREK birbirine donusur (Menu/Kapat, Kopyala/Kopyalandi,
 * Ses Acik/Kapali gibi).
 *
 * Giden ikon ters yone donerek kuculur, gelen ikon yaylanarak yerine oturur.
 * Degisimin kendisi `aria-live` ile duyurulur, boylece gecisi goremeyen
 * kullanici da yeni durumu ogrenir. Hareket azaltildiginda ikon dogrudan
 * degisir.
 */
export function IconMorph({
  state,
  icons,
  label,
  showLabel = false,
  turn = 90,
}: IconMorphProps) {
  const reduced = useReducedMotion();

  return (
    <span
      style={{
        display: "inline-grid",
        placeItems: "center",
        position: "relative",
        width: "1.25em",
        height: "1.25em",
        lineHeight: 1,
      }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={state}
          aria-hidden="true"
          style={{ gridArea: "1 / 1", display: "grid", placeItems: "center" }}
          initial={reduced ? false : { rotate: -turn, scale: 0.4, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { rotate: turn, scale: 0.4, opacity: 0 }}
          transition={springFor(reduced, SPRING_SNAPPY)}
        >
          {icons[state]}
        </motion.span>
      </AnimatePresence>
      <span className={showLabel ? undefined : "sr-only"} aria-live="polite">
        {label}
      </span>
    </span>
  );
}
