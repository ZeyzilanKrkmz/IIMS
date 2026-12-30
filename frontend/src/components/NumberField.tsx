import { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./NumberField.module.css";
import { Odometer } from "./Odometer";
import { Shake } from "./Shake";
import { SPRING_SNAPPY, springFor } from "@/lib/motion";

export interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  hint?: string;
  /** Dogrulama hatasi metni; verilirse alan gecersiz sayilir. */
  error?: string | null;
}

/**
 * Sayi girisi: deger degistiginde rakamlar dikey eksende kayarak (odometer)
 * guncellenir ve aktif kutu odak halkasiyla vurgulanir.
 *
 * Hata durumunda alan yatay eksende hizlica titrer ve kenarlik kirmiziya
 * doner - ancak renk TEK gosterge degildir: hata ayrica ikon + metin olarak da
 * yazilir ve `aria-invalid` / `aria-describedby` ile duyurulur (s.9.8, s.9.9).
 */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  hint,
  error = null,
}: NumberFieldProps) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const invalid = Boolean(error);

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>

      {/* Hata degistiginde titreme tetiklenir */}
      <Shake trigger={error ?? ""} active={invalid}>
        <div className={`${styles.box} ${invalid ? styles.invalid : ""}`}>
          {focused && !reduced && (
            <motion.span
              className={styles.ring}
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={springFor(reduced, SPRING_SNAPPY)}
            />
          )}
          {focused && reduced && <span className={styles.ring} aria-hidden="true" />}

          <span className={styles.readout}>
            <Odometer value={value} ariaLabel={label} />
          </span>

          <input
            id={id}
            className={styles.input}
            type="number"
            value={Number.isFinite(value) ? value : ""}
            min={min}
            max={max}
            aria-invalid={invalid}
            aria-describedby={invalid ? `${id}-error` : hint ? `${id}-hint` : undefined}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => onChange(e.target.valueAsNumber)}
          />
        </div>
      </Shake>

      {invalid ? (
        <p className={styles.error} id={`${id}-error`} role="alert">
          <span aria-hidden="true">!</span>
          {error}
        </p>
      ) : hint ? (
        <p className={styles.hint} id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
