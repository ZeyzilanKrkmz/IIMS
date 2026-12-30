import { motion, useReducedMotion } from "motion/react";
import styles from "./Odometer.module.css";
import { SPRING_LIFT, springFor } from "@/lib/motion";

export interface OdometerProps {
  value: number;
  /** Deger sonrasi birim/son ek (ornek: "%"). Kaymaz. */
  suffix?: string;
  /** Ekran okuyucu icin degerin anlami (ornek: "uygun madde sayısı"). */
  ariaLabel?: string;
  className?: string;
}

/**
 * Sayilarin dikey eksende kayarak (odometer) guncellendigi gosterim.
 *
 * Her basamak kendi makarasinda 0-9 serisini tasir ve dogru rakama yaylanir;
 * basamaklar hafif gecikmeyle hareket ettigi icin sayi bir slot makinesi gibi
 * oturur. `prefers-reduced-motion` altinda kayma olmaz, deger dogrudan yazilir.
 *
 * Deger ayrica metin olarak da sunulur: makara bilgi SAKLAMAZ.
 */
export function Odometer({ value, suffix, ariaLabel, className }: OdometerProps) {
  const reduced = useReducedMotion();
  const text = `${value}${suffix ?? ""}`;
  const digits = String(Math.trunc(Math.abs(value))).split("");
  const negative = value < 0;

  return (
    <span className={[styles.odometer, className].filter(Boolean).join(" ")}>
      {/* Gercek deger: ekran okuyucu bunu okur */}
      <span className="sr-only">{ariaLabel ? `${ariaLabel}: ${text}` : text}</span>

      <span aria-hidden="true">
        {negative && <span className={styles.static}>−</span>}
        {digits.map((d, i) => (
          <Reel key={`${digits.length}-${i}`} digit={Number(d)} index={i} reduced={Boolean(reduced)} />
        ))}
        {suffix && <span className={styles.static}>{suffix}</span>}
      </span>
    </span>
  );
}

function Reel({ digit, index, reduced }: { digit: number; index: number; reduced: boolean }) {
  if (reduced) {
    return <span className={styles.static}>{digit}</span>;
  }
  return (
    <span className={styles.reel}>
      <motion.span
        initial={false}
        /* Makara yukari kayar: hedef rakam goruntu alanina oturur */
        animate={{ y: `-${digit}em` }}
        transition={springFor(reduced, { ...SPRING_LIFT, delay: index * 0.05 })}
        style={{ display: "block" }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className={styles.digit}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}
