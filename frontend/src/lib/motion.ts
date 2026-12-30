/*
 * Ortak Framer Motion (paket adi: "motion") gecis tanimlari.
 * DESIGN 10: transform/opacity tabanli, olculebilir, reduced-motion dostu.
 * Sureler tokens.css ile ayni ADAY degerlerden turetilir (saniye cinsinden).
 */
import type { Transition, Variants } from "motion/react";

export const DURATION = {
  instant: 0.1,
  fast: 0.16,
  base: 0.22,
  expressive: 0.4,
} as const;

export const EASE_STANDARD: Transition["ease"] = [0.2, 0.7, 0.2, 1];

/** Karti/paneli hafifce yukari getirerek goruntuler (DESIGN 10 "staging"). */
export const riseIn: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

/** Liste ogelerini sirali getirmek icin (secondary motion / follow-through). */
export const staggerParent: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};

export const baseTransition: Transition = {
  duration: DURATION.base,
  ease: EASE_STANDARD,
};
