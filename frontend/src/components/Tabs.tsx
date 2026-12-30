import { useId, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./Tabs.module.css";
import { SPRING_SNAPPY, springFor } from "@/lib/motion";

export interface TabItem {
  id: string;
  label: string;
  /** Istege bagli sayi rozeti - gercek bir degeri olmali (s.2). */
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  onInk?: boolean;
}

/**
 * Sekmeler: aktif arka plan gostergesi bir sekmeden digerine AKISKAN bir
 * yaylanmayla kayar (`layoutId`).
 *
 * Yerli klavye davranisi elle saglanir: sol/sag ok tuslari sekmeler arasinda
 * dolasir, Home/End uclara gider (WAI-ARIA tabs deseni). `prefers-reduced-motion`
 * altinda gosterge aninda yer degistirir.
 */
export function Tabs({ items, value, onChange, label, onInk = false }: TabsProps) {
  const reduced = useReducedMotion();
  const groupId = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function focusAt(index: number) {
    const next = items[(index + items.length) % items.length];
    if (!next) return;
    onChange(next.id);
    refs.current[next.id]?.focus();
  }

  return (
    <div
      className={`${styles.list} ${onInk ? styles.onInk : ""}`}
      role="tablist"
      aria-label={label}
      onKeyDown={(e) => {
        const i = items.findIndex((t) => t.id === value);
        if (e.key === "ArrowRight") {
          e.preventDefault();
          focusAt(i + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          focusAt(i - 1);
        } else if (e.key === "Home") {
          e.preventDefault();
          focusAt(0);
        } else if (e.key === "End") {
          e.preventDefault();
          focusAt(items.length - 1);
        }
      }}
    >
      {items.map((tab) => {
        const selected = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            id={`${groupId}-${tab.id}`}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={`${styles.tab} ${selected ? styles.active : ""}`}
            onClick={() => onChange(tab.id)}
          >
            {selected && (
              <motion.span
                layoutId={`${groupId}-indicator`}
                className={styles.indicator}
                aria-hidden="true"
                transition={springFor(reduced, SPRING_SNAPPY)}
              />
            )}
            <span style={{ position: "relative", zIndex: 1 }}>{tab.label}</span>
            {tab.count !== undefined && (
              <span className={styles.count} style={{ position: "relative", zIndex: 1 }}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
