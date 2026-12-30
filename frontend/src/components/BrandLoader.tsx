import { motion, useReducedMotion } from "motion/react";
import styles from "./BrandLoader.module.css";
import { PosterWindow, PosterLabel } from "./PosterWindow";

export interface BrandLoaderProps {
  /** Ne yuklendigini soyleyen kisa metin. */
  label?: string;
}

/**
 * Acilis / rota yukleme ekrani.
 *
 * SAHTE ILERLEME YOKTUR: suresi bilinmeyen bir is icin yuzde ya da dolan cubuk
 * gostermek kullaniciyi yanilttigi icin yalnizca belirsiz bir hareket kullanilir
 * (DESIGN s.12). Durum ayrica `role="status"` ile metin olarak duyurulur.
 */
export function BrandLoader({ label = "Yükleniyor" }: BrandLoaderProps) {
  const reduced = useReducedMotion();

  return (
    <div className={styles.wrap} role="status" aria-live="polite" aria-busy="true">
      <div className={styles.card}>
        <div className={styles.poster}>
          <PosterWindow
            letters="BAUN"
            tone="ink"
            ariaLabel="BAUN — Akıllı Staj Süreç Yönetim Sistemi"
            topLabel={<PosterLabel title="Akıllı Staj" note="Süreç Yönetim Sistemi" />}
            bottomLabel={<PosterLabel title="DEMO" note="sentetik veri" />}
          />
        </div>

        <div className={styles.foot}>
          <span className={styles.text}>{label}…</span>
          <span className={styles.track}>
            {reduced ? (
              <span className={styles.sweep} />
            ) : (
              <motion.span
                className={styles.sweep}
                initial={{ left: "-38%" }}
                animate={{ left: "100%" }}
                transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
