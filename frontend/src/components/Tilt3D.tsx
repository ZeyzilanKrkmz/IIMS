import { useRef, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "motion/react";
import styles from "./Tilt3D.module.css";
import { TILT_SPRING } from "@/lib/motion";

export interface Tilt3DProps {
  children: ReactNode;
  /** Maksimum egim acisi (derece). */
  max?: number;
  /** Imlec altinda z ekseninde yukselme (px). */
  lift?: number;
  /** Cam parlamasi gosterilsin mi. */
  sheen?: boolean;
  className?: string;
  sceneClassName?: string;
}

/**
 * Imlec takipli 3D egim (docs/DESIGN.md s.10).
 *
 * Fizik: ham imlec konumu dogrudan uygulanmaz; `useSpring` ile yumusatilir, bu
 * yuzden yuzey imlece bir kutle gibi gecikmeli ve salinimli uyar.
 *
 * Erisilebilirlik: `prefers-reduced-motion: reduce` altinda egim, yukselme ve
 * parlama tamamen devre disidir (hem JS hem CSS tarafinda). Efekt yalnizca
 * gorseldir; hicbir bilgi veya etkilesim buna bagli degildir. Dokunmatik ve
 * klavye kullaniminda da icerik aynen erisilebilir kalir.
 */
export function Tilt3D({
  children,
  max = 7,
  lift = 24,
  sheen = true,
  className,
  sceneClassName,
}: Tilt3DProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  // -0.5 .. 0.5 araliginda normalize imlec konumu
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const hovered = useMotionValue(0);

  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [max, -max]), TILT_SPRING);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-max, max]), TILT_SPRING);
  const z = useSpring(useTransform(hovered, [0, 1], [0, lift]), TILT_SPRING);
  const sheenOpacity = useSpring(useTransform(hovered, [0, 1], [0, 1]), TILT_SPRING);

  function handleMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    px.set(nx - 0.5);
    py.set(ny - 0.5);
    el.style.setProperty("--sheen-x", `${nx * 100}%`);
    el.style.setProperty("--sheen-y", `${ny * 100}%`);
  }

  function reset() {
    px.set(0);
    py.set(0);
    hovered.set(0);
  }

  return (
    <div
      ref={ref}
      className={`${styles.scene} ${sceneClassName ?? ""}`}
      onPointerMove={handleMove}
      onPointerEnter={() => !reduced && hovered.set(1)}
      onPointerLeave={reset}
    >
      <motion.div
        className={`${styles.surface} ${className ?? ""}`}
        style={
          reduced
            ? undefined
            : { rotateX, rotateY, translateZ: z, transformPerspective: 1100 }
        }
      >
        {children}
        {sheen && !reduced && (
          <motion.span className={styles.sheen} style={{ opacity: sheenOpacity }} aria-hidden="true" />
        )}
      </motion.div>
    </div>
  );
}
