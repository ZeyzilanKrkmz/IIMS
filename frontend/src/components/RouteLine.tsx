/*
 * RouteLine / RouteNode (DESIGN 8 / 10): staj rotası, süreç verisine dayalı.
 * Metin + durum; sadece şekil/renk değil. Reduced motion'da sabit.
 * Aşamalar veriyle gelir; bilinmeyen aşamaya sahte ilerleme atanmaz (DESIGN 7.1).
 */
import { motion, useReducedMotion } from "motion/react";
import type { RouteStage, StageState } from "../mock/student";
import { DURATION, EASE_STANDARD } from "../lib/motion";

const STATE_TEXT: Record<StageState, string> = {
  done: "Tamamlandı",
  current: "Şimdi burada",
  upcoming: "Sıradaki",
};

export function RouteLine({ stages }: { stages: readonly RouteStage[] }) {
  const reduce = useReducedMotion();

  return (
    <ol className="route" aria-label="Staj rotası">
      {stages.map((stage, i) => (
        <li key={stage.id} className={`route__item route__item--${stage.state}`}>
          {i > 0 && <span className="route__connector" aria-hidden="true" />}
          <motion.span
            className="route__node"
            aria-hidden="true"
            initial={reduce ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: DURATION.base, ease: EASE_STANDARD, delay: i * 0.06 }}
          >
            {stage.state === "current" && !reduce && (
              <motion.span
                className="route__pulse"
                aria-hidden="true"
                animate={{ scale: [1, 1.8], opacity: [0.5, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
              />
            )}
            {stage.state === "done" ? (
              <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 10.5 8.5 14 15 6" />
              </svg>
            ) : (
              <span className="route__dot" />
            )}
          </motion.span>
          <span className="route__label">
            <span className="route__title">{stage.label}</span>
            <span className="route__state">{STATE_TEXT[stage.state]}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
