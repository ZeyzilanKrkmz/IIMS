import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./AnimatedCheckbox.module.css";
import { SPRING_SNAPPY, springFor } from "@/lib/motion";

export interface AnimatedCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  /** Devre disi birakma sebebi - sebepsiz devre disi birakma yapilmaz (s.9.4). */
  disabledReason?: string;
}

/** Tik isaretinin yolu ve yaklasik uzunlugu (stroke-dasharray icin). */
const TICK_PATH = "M3 7.6 L6.4 11 L13 3.6";
const TICK_LENGTH = 17;

/**
 * Onay kutusu: tiklandiginda dis cerceve renk degistirir ve icindeki tik
 * isareti `stroke-dashoffset` animasyonuyla CIZILEREK belirir.
 *
 * Yerli `<input type="checkbox">` korunur; klavye, odak ve ekran okuyucu
 * davranisi tarayicidan gelir, SVG yalnizca gorunumdur.
 * `prefers-reduced-motion` altinda tik cizilmeden dogrudan gorunur.
 */
export function AnimatedCheckbox({
  checked,
  onChange,
  children,
  disabledReason,
}: AnimatedCheckboxProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const disabled = Boolean(disabledReason);

  return (
    <label className={`${styles.wrap} ${disabled ? styles.disabled : ""}`} htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        className={styles.native}
        checked={checked}
        disabled={disabled}
        aria-describedby={disabled ? `${id}-why` : undefined}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={`${styles.box} ${checked ? styles.checked : ""}`} aria-hidden="true">
        <svg className={styles.tick} viewBox="0 0 16 14">
          <motion.path
            d={TICK_PATH}
            strokeDasharray={TICK_LENGTH}
            initial={false}
            /* Cizgi, dashoffset TICK_LENGTH -> 0 giderken "cizilir" */
            animate={{ strokeDashoffset: checked ? 0 : TICK_LENGTH }}
            transition={springFor(reduced, SPRING_SNAPPY)}
          />
        </svg>
      </span>
      <span className={styles.text}>
        {children}
        {disabled && (
          <span className={styles.note} id={`${id}-why`}>
            {disabledReason}
          </span>
        )}
      </span>
    </label>
  );
}
