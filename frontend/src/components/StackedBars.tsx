import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./StackedBars.module.css";
import { SPRING_SOFT, springFor } from "@/lib/motion";
import type { BarGroup, BarSeries } from "@/mock/workflow";

export interface StackedBarsProps {
  series: BarSeries[];
  groups: BarGroup[];
  /** Grafigin neyi gosterdigi; bos birakilamaz (anlamsiz etiket yasak). */
  caption: string;
  /** Veri kaynaginin durumu; MOCK ise acikca yazilir. */
  sourceNote: string;
}

/**
 * Yigili sutun grafigi (docs/DESIGN.md s.8/s.10).
 * - Grafik role="img" ve acik bir etiketle sunulur.
 * - Her segment klavye ile odaklanabilir ve degerini metin olarak bildirir.
 * - Tam veri HER ZAMAN erisilebilir tablo olarak da verilir.
 */
export function StackedBars({ series, groups, caption, sourceNote }: StackedBarsProps) {
  const [hint, setHint] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const totals = groups.map((g) => series.reduce((sum, s) => sum + (g.values[s.key] ?? 0), 0));
  const max = Math.max(...totals, 1);

  return (
    <div className={styles.wrap}>
      <div
        className={styles.chart}
        role="img"
        aria-label={`${caption}. Tam veri aşağıdaki tabloda listelenmiştir.`}
      >
        {groups.map((group, gi) => (
          <div key={group.period} className={styles.column}>
            <div className={styles.stack} style={{ height: `${(totals[gi] / max) * 100}%` }}>
              {series.map((s, si) => {
                const value = group.values[s.key] ?? 0;
                if (value === 0) return null;
                const pct = (value / Math.max(totals[gi], 1)) * 100;
                const text = `${group.period} — ${s.label}: ${value}`;
                return (
                  <motion.button
                    key={s.key}
                    type="button"
                    className={styles.segment}
                    style={{ background: s.color, originY: 1 }}
                    initial={reduced ? false : { height: 0 }}
                    animate={{ height: `${pct}%` }}
                    /* Segmentler yayla yukselir; gecikme yalnizca girise
                       ozgudur ve degerler ANINDA erisilebilir tabloda da
                       yazilidir, yani animasyon bilgi saklamaz. */
                    transition={springFor(reduced, { ...SPRING_SOFT, delay: gi * 0.05 + si * 0.03 })}
                    aria-label={text}
                    onMouseEnter={() => setHint(text)}
                    onMouseLeave={() => setHint(null)}
                    onFocus={() => setHint(text)}
                    onBlur={() => setHint(null)}
                  />
                );
              })}
            </div>
            <span className={styles.colLabel}>{group.period}</span>
          </div>
        ))}
      </div>

      <p
        className={`${styles.tooltip} ${hint ? "" : styles.tooltipEmpty}`}
        aria-live="polite"
      >
        {hint ?? "Bir sütun bölümüne odaklanın veya gelin."}
      </p>

      <ul className={styles.legend}>
        {series.map((s) => (
          <li key={s.key} className={styles.legendItem}>
            <span className={styles.swatch} style={{ background: s.color }} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>

      <details className={styles.details}>
        <summary className={styles.summary}>Veriyi tablo olarak göster</summary>
        <table className={styles.table}>
          <caption>
            {caption} — {sourceNote}
          </caption>
          <thead>
            <tr>
              <th scope="col">Dönem</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
              <th scope="col">Toplam</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g, gi) => (
              <tr key={g.period}>
                <th scope="row">{g.period}</th>
                {series.map((s) => (
                  <td key={s.key}>{g.values[s.key] ?? 0}</td>
                ))}
                <td>{totals[gi]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
