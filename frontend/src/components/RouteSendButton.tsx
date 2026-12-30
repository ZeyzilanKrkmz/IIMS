/*
 * RouteSendButton (DESIGN 10 / 11): özgün rota temalı birincil eylem.
 * Düğüm -> çizgi -> hedef düğüm motifi; hover'da rota hedefe doğru çizilir.
 * Başarı sunucu yanıtına bağlıdır; buton tek başına başarı göstermez.
 * Fikir Scrolltide send-button'dan; birebir/ayırt edilemez kopya DEĞİL.
 */
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DURATION, EASE_STANDARD } from "../lib/motion";

interface RouteSendButtonProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}

export function RouteSendButton({ children, onClick, disabled }: RouteSendButtonProps) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type="button"
      className="route-send"
      onClick={onClick}
      disabled={disabled}
      whileHover={reduce || disabled ? undefined : "hover"}
      whileTap={reduce || disabled ? undefined : { scale: 0.98 }}
      initial="rest"
      animate="rest"
      transition={{ duration: DURATION.instant }}
    >
      <span className="route-send__label">{children}</span>
      <svg className="route-send__graphic" viewBox="0 0 48 24" width="48" height="24" aria-hidden="true" fill="none">
        <circle cx="5" cy="12" r="3" fill="currentColor" />
        <motion.path
          d="M8 12 H34"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          variants={{
            rest: { pathLength: 0.45, opacity: 0.7 },
            hover: { pathLength: 1, opacity: 1 },
          }}
          transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
        />
        <motion.g
          variants={{ rest: { x: 0 }, hover: { x: 6 } }}
          transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
        >
          <circle cx="37" cy="12" r="4" fill="currentColor" />
          <path d="M35.5 12 L38.5 12 M37 10.5 L37 13.5" stroke="var(--brand-ink)" strokeWidth="1.5" strokeLinecap="round" />
        </motion.g>
      </svg>
    </motion.button>
  );
}
