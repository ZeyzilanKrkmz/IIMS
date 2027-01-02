import { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./SplineChart.module.css";
import { SPRING_LIFT, springFor } from "@/lib/motion";

export interface SplinePoint {
  label: string;
  value: number;
}

export interface SplineChartProps {
  points: SplinePoint[];
  /** Grafigin ne olctugu - erisilebilir ad. */
  caption: string;
  /** Deger birimi (ornek: "başvuru"). */
  unit?: string;
  height?: number;
}

/*
 * viewBox genisligi. SVG oranini korudugu icin bu deger `height` ile birlikte
 * grafigin EN-BOY oranini belirler: dar bir W, genis kartlarda grafigi asiri
 * uzun yapiyordu. 1100 / 170 ~ 6.5:1 serit orani verir.
 */
const W = 1100;
const PAD_X = 14;
const PAD_Y = 18;

/**
 * Catmull-Rom egrisini kubik Bezier'e cevirerek yumusak bir spline uretir.
 * Basit bir "quadratic ortalama" yerine bunu kullanmamizin sebebi, egrinin
 * TUM veri noktalarindan gercekten gecmesi: grafik degeri yanlis gostermez.
 */
function splinePath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length < 2) return "";
  const d: string[] = [`M ${pts[0].x} ${pts[0].y}`];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    // Catmull-Rom -> Bezier kontrol noktalari (tension 0.5)
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d.push(`C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`);
  }
  return d.join(" ");
}

/**
 * Egri (spline) grafik. Aktif veri noktasi 3D yukselme efekti ve canli
 * parilti (pulse) ile vurgulanir; tooltip cam bir baloncuk olarak yukselir.
 *
 * Erisilebilirlik: her veri noktasi klavyeyle odaklanabilir gercek bir
 * butondur ve degeri `aria-label` ile okunur; ayrica tum seri her zaman
 * erisilebilir bir tablo olarak da sunulur, yani bilgi yalnizca grafikte
 * durmaz (s.9.8). `prefers-reduced-motion` altinda parilti ve yukselme kalkar.
 */
export function SplineChart({ points, caption, unit, height = 180 }: SplineChartProps) {
  const reduced = useReducedMotion();
  const gradientId = useId();
  const [active, setActive] = useState<number | null>(null);

  if (points.length === 0) return null;

  const values = points.map((p) => p.value);
  const max = Math.max(...values);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const H = height;

  const coords = points.map((p, i) => ({
    x: PAD_X + (i / Math.max(points.length - 1, 1)) * (W - PAD_X * 2),
    y: PAD_Y + (1 - (p.value - min) / span) * (H - PAD_Y * 2),
  }));

  const line = splinePath(coords);
  const area = `${line} L ${coords[coords.length - 1].x} ${H} L ${coords[0].x} ${H} Z`;
  const activePoint = active !== null ? coords[active] : null;

  return (
    <div className={styles.wrap}>
      <div className={styles.plot}>
        <svg
          className={styles.svg}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${caption}. Tam veri aşağıdaki tabloda listelenmiştir.`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-cobalt)" stopOpacity="0.26" />
              <stop offset="100%" stopColor="var(--brand-cobalt)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Taban cizgisi */}
          <line className={styles.grid} x1="0" y1={H - PAD_Y} x2={W} y2={H - PAD_Y} />

          <path d={area} fill={`url(#${gradientId})`} />
          {/* Cizim efekti: pathLength={1} ile yol uzunlugu 1'e normalize edilir,
              boylece dashoffset'i 1'den 0'a goturmek egriyi soldan saga cizer. */}
          <motion.path
            className={styles.line}
            d={line}
            pathLength={1}
            strokeDasharray={1}
            initial={reduced ? false : { strokeDashoffset: 1 }}
            animate={{ strokeDashoffset: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.9, ease: "easeOut" }}
          />

          {coords.map((c, i) => {
            const isActive = active === i;
            return (
              <g key={points[i].label}>
                {isActive && !reduced && (
                  <motion.circle
                    className={styles.pulse}
                    cx={c.x}
                    cy={c.y}
                    r={6}
                    animate={{ r: [6, 16], opacity: [0.6, 0] }}
                    transition={{ duration: 1.3, repeat: Infinity, ease: "easeOut" }}
                  />
                )}
                <motion.circle
                  className={`${styles.point} ${isActive ? styles.pointActive : ""}`}
                  cx={c.x}
                  cy={c.y}
                  r={5}
                  animate={reduced ? {} : { scale: isActive ? 1.6 : 1 }}
                  style={{ originX: `${c.x}px`, originY: `${c.y}px` }}
                  transition={springFor(reduced, SPRING_LIFT)}
                />
                {/* Genis, erisilebilir isabet alani */}
                <circle
                  className={styles.hit}
                  cx={c.x}
                  cy={c.y}
                  r={18}
                  tabIndex={0}
                  role="button"
                  aria-label={`${points[i].label}: ${points[i].value}${unit ? ` ${unit}` : ""}`}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                />
              </g>
            );
          })}
        </svg>

        {/* 3D yukselen cam tooltip */}
        {activePoint && active !== null && (
          <motion.div
            className={styles.tip}
            style={{
              left: `${(activePoint.x / W) * 100}%`,
              top: `${(activePoint.y / H) * 100}%`,
            }}
            initial={reduced ? false : { opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: -10, scale: 1 }}
            transition={springFor(reduced, SPRING_LIFT)}
          >
            <span className={styles.tipValue}>{points[active].value}</span>
            {unit ? ` ${unit}` : ""} · {points[active].label}
          </motion.div>
        )}
      </div>

      <div className={styles.axis}>
        <span>{points[0].label}</span>
        <span>{points[points.length - 1].label}</span>
      </div>

      <details>
        <summary className={styles.axis}>Grafiğin verisini tablo olarak göster</summary>
        <table>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Dönem</th>
              <th scope="col">Değer{unit ? ` (${unit})` : ""}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.label}>
                <th scope="row">{p.label}</th>
                <td>{p.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
