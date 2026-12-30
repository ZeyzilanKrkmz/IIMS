/*
 * StackedBars (DESIGN 8 / 10): donem bazli yigili cubuklar.
 * Gercek veri degisiminde gecis + HER ZAMAN erisilebilir tablo karsiligi
 * (standart 5/18). Veri semantigi/etiket demo'dur; gercek metrik degildir.
 */
import { motion, useReducedMotion } from "motion/react";
import type { StackPeriod } from "../mock/admin";
import { STACK_SEGMENT_KEYS } from "../mock/admin";
import { DURATION, EASE_STANDARD } from "../lib/motion";

function total(period: StackPeriod): number {
  return period.segments.reduce((sum, s) => sum + s.value, 0);
}

export function StackedBars({
  data,
  caption,
}: {
  data: readonly StackPeriod[];
  caption: string;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...data.map(total));

  return (
    <div className="stack">
      <div className="stack__legend" aria-hidden="true">
        {STACK_SEGMENT_KEYS.map((s) => (
          <span key={s.key} className="stack__legend-item">
            <span className="stack__swatch" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      <div className="stack__chart" role="img" aria-label={caption}>
        {data.map((period) => (
          <div key={period.period} className="stack__col">
            <div className="stack__bar" style={{ height: `${(total(period) / max) * 100}%` }}>
              {period.segments.map((seg) => (
                <motion.span
                  key={seg.key}
                  className="stack__seg"
                  style={{ background: seg.color }}
                  initial={reduce ? false : { scaleY: 0 }}
                  animate={{
                    scaleY: 1,
                    flexGrow: total(period) ? seg.value / total(period) : 0,
                  }}
                  transition={{ duration: DURATION.expressive, ease: EASE_STANDARD }}
                  title={`${period.period} - ${seg.label}: ${seg.value}`}
                />
              ))}
            </div>
            <span className="stack__xlabel">{period.period}</span>
          </div>
        ))}
      </div>

      {/* Erisilebilir tablo alternatifi (standart 18). */}
      <table className="stack__table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Dönem</th>
            {STACK_SEGMENT_KEYS.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
            <th scope="col">Toplam</th>
          </tr>
        </thead>
        <tbody>
          {data.map((period) => (
            <tr key={period.period}>
              <th scope="row">{period.period}</th>
              {period.segments.map((seg) => (
                <td key={seg.key}>{seg.value}</td>
              ))}
              <td>{total(period)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
