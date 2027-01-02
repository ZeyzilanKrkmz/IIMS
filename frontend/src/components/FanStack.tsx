import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./FanStack.module.css";
import { SPRING_LIFT, springFor } from "@/lib/motion";

export interface FanStackItem {
  id: string;
  content: ReactNode;
}

export interface FanStackProps {
  items: FanStackItem[];
  label: string;
  /** Yelpazenin toplam acilma genisligi (px, tek yone). */
  spread?: number;
  /** Uc kartlarin egim acisi (derece). */
  angle?: number;
  onSelect?: (id: string) => void;
  hint?: string;
}

/**
 * Ust uste binmis kartlar imlec/odak ile YELPAZE gibi acilir
 * (rotate + translateX), tiklaninca acik kalir.
 *
 * Fizik: acilma yay (spring) ile cozulur, kartlar sirayla yerlesir.
 * Erisilebilirlik: her kart gercek bir butondur; klavye ile gezilebilir ve
 * odaklanan kart yelpazeyi acar, boylece fare olmadan da ayni bilgi gorunur.
 * `prefers-reduced-motion` altinda yelpaze yerine duz bir dizi gosterilir.
 */
export function FanStack({
  items,
  label,
  spread = 112,
  angle = 9,
  onSelect,
  hint = "üzerine gelin veya sekme ile gezin",
}: FanStackProps) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const reduced = useReducedMotion();
  const count = items.length;
  if (count === 0) return null;

  const expanded = open || pinned;
  const mid = (count - 1) / 2;

  return (
    <div
      className={styles.wrap}
      role="group"
      aria-label={label}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => setOpen(false)}
    >
      {items.map((item, i) => {
        // Merkeze gore konum: -mid .. +mid
        const offset = i - mid;
        return (
          <motion.button
            key={item.id}
            type="button"
            className={`${styles.item} ${expanded ? styles.open : ""}`}
            initial={false}
            animate={
              reduced
                ? {}
                : expanded
                  ? { x: offset * spread, rotate: offset * angle, y: Math.abs(offset) * 6, zIndex: count - i }
                  : { x: offset * 7, rotate: offset * 1.6, y: Math.abs(offset) * 3, zIndex: count - i }
            }
            transition={springFor(reduced, { ...SPRING_LIFT, delay: reduced ? 0 : i * 0.03 })}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onClick={() => {
              setPinned((p) => !p);
              onSelect?.(item.id);
            }}
            aria-expanded={expanded}
          >
            {item.content}
          </motion.button>
        );
      })}
      <span className={styles.hint} aria-hidden="true">
        {hint}
      </span>
    </div>
  );
}
