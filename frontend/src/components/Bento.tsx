import {
  createContext,
  useContext,
  useRef,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import styles from "./Bento.module.css";
import { GlassPanel } from "./Glass";
import { TILT_SPRING } from "@/lib/motion";

/* ------------------------------------------------------------------ grid */

export type BentoWidth = 3 | 4 | 5 | 6 | 7 | 8 | 12;

export function BentoGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={[styles.grid, className].filter(Boolean).join(" ")}>{children}</div>;
}

/* ------------------------------------------------------- derinlik baglami */

/**
 * Kartin egim degerleri ic katmanlara buradan gecer. Boylece `BentoLayer`
 * kendi imlec dinleyicisini kurmadan ayni harekete baglanir.
 */
interface TiltContext {
  rotateX: MotionValue<number>;
  rotateY: MotionValue<number>;
  reduced: boolean;
}

const TiltCtx = createContext<TiltContext | null>(null);

/* ------------------------------------------------------------------ kart */

export interface BentoCardProps {
  children: ReactNode;
  width?: BentoWidth;
  tall?: boolean;
  /** Koyu murekkep cam varyanti. */
  ink?: boolean;
  /** Metin agirlikli kartlar icin daha opak cam (okunurluk). */
  strong?: boolean;
  /** Ic ogenin kart sinirindan tasmasina izin ver (pop-out derinligi). */
  popOut?: boolean;
  /**
   * Hareket kademesi (DESIGN s.10: "her ogeyi ayni oranda sallama").
   *
   * - "quiet" (VARSAYILAN): kart imlece egilmez, parlama yoktur, ic katmanlar
   *   duz durur. Yalnizca uzerine gelindiginde hafifce yukselir.
   * - "focal": imlece duyarli egim + specular parlama + ic katman paralaksi.
   *
   * Bir ekranda EN FAZLA BIR kart "focal" olmalidir. Hepsi birden imlece tepki
   * verince sayfa tek bir yuzey gibi degil, bagimsiz parcalar gibi davraniyor.
   */
  depth?: "quiet" | "focal";
  /** Maksimum egim acisi (derece). Yalnizca depth="focal" icin. */
  max?: number;
  className?: string;
  ariaLabel?: string;
}

/**
 * 3D Bento karti: Liquid Glass yuzey + imlece duyarli perspektif egilmesi +
 * imleci takip eden ozel parlama (specular glare).
 *
 * Fizik: ham imlec konumu dogrudan uygulanmaz, `useSpring` ile yumusatilir.
 * Erisilebilirlik: `prefers-reduced-motion` altinda egim, paralaks ve parlama
 * tamamen kapanir (hem JS hem CSS tarafinda); kart ve icerigi aynen kalir.
 * Performans: yalnizca `transform` ve `opacity` animasyonlanir (GPU).
 */
export function BentoCard({
  children,
  width = 4,
  tall = false,
  ink = false,
  strong = false,
  popOut = false,
  depth = "quiet",
  max = 5,
  className,
  ariaLabel,
}: BentoCardProps) {
  const reducedPref = useReducedMotion() ?? false;
  // Sakin kartlar, hareket tercihi ne olursa olsun egilmez.
  const reduced = reducedPref || depth !== "focal";
  const ref = useRef<HTMLDivElement>(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const hovered = useMotionValue(0);

  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [max, -max]), TILT_SPRING);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-max, max]), TILT_SPRING);
  const glareOpacity = useSpring(useTransform(hovered, [0, 1], [0, 1]), TILT_SPRING);

  function handleMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    px.set(nx - 0.5);
    py.set(ny - 0.5);
    el.style.setProperty("--glare-x", `${nx * 100}%`);
    el.style.setProperty("--glare-y", `${ny * 100}%`);
  }

  function reset() {
    px.set(0);
    py.set(0);
    hovered.set(0);
  }

  const cell = [
    styles.scene,
    depth === "focal" ? styles.focal : styles.quiet,
    styles[`w${width}` as keyof typeof styles] as string,
    tall ? styles.h2 : styles.h1,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={ref}
      className={cell}
      onPointerMove={handleMove}
      onPointerEnter={() => !reduced && hovered.set(1)}
      onPointerLeave={reset}
    >
      <TiltCtx.Provider value={{ rotateX, rotateY, reduced }}>
        <motion.div
          style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 1100 }}
          className={styles.card}
          aria-label={ariaLabel}
        >
          <GlassPanel
            ink={ink}
            strong={strong}
            /*
             * hud-corners: styles/hud.css - dekoratif kose ayraclari. Yalnizca
             * KOYU kartlarda; acik kartlarda zaten kenarlik var ve her karta
             * koymak gurultu olurdu.
             */
            className={[styles.surface, popOut ? styles.popOut : "", ink ? "hud-corners" : ""]
              .filter(Boolean)
              .join(" ")}
          >
            {children}
          </GlassPanel>
          {!reduced && (
            <motion.span
              className={[styles.glare, ink ? styles.inkGlare : ""].filter(Boolean).join(" ")}
              style={{ opacity: glareOpacity }}
              aria-hidden="true"
            />
          )}
        </motion.div>
      </TiltCtx.Provider>
    </div>
  );
}

/* --------------------------------------------------------------- katmanlar */

/**
 * Kart icinde derinlik katmani. Kart egilirken farkli `translateZ` degerleriyle
 * havada suzulur ve paralaks yaratir. Kart baglami yoksa sessizce duz render
 * edilir, yani kart disinda da guvenle kullanilabilir.
 */
export function BentoLayer({
  children,
  depth = 1,
  className,
}: {
  children: ReactNode;
  depth?: 1 | 2 | 3;
  className?: string;
}) {
  const ctx = useContext(TiltCtx);
  const z = depth === 3 ? 56 : depth === 2 ? 34 : 18;
  const classes = [styles.layer, className].filter(Boolean).join(" ");

  if (!ctx || ctx.reduced) {
    return <div className={classes}>{children}</div>;
  }

  return (
    <motion.div className={classes} style={{ translateZ: z, transformStyle: "preserve-3d" }}>
      {children}
    </motion.div>
  );
}

/** Kart sinirindan tasabilen gorsel/obje katmani (pop-out). */
export function BentoPopOut({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <BentoLayer depth={3} className={[styles.popOut, className].filter(Boolean).join(" ")}>
      {children}
    </BentoLayer>
  );
}
