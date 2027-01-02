/*
 * Paylasilan fizik (spring) ayarlari - docs/DESIGN.md s.10.
 *
 * s.10 uyarisi: "her ogeyi ayni oranda sallama". Bu yuzden tek bir genel
 * animasyon yerine amaca gore ayrilmis birkac yay tanimi vardir ve yogunluk
 * role gore degisir (ogrenci paneli daha karakterli, komisyon/yonetici sakin).
 *
 * Tum tuketiciler `useReducedMotion()` ile bu ayarlari devre disi birakmalidir;
 * hareket azaltildiginda ISLEV veya veri kaybi olmaz, yalnizca gecis kalkar.
 */
import type { Transition } from "motion/react";

/** Agir, yumusak: buyuk yuzeyler ve giris animasyonlari. */
export const SPRING_SOFT: Transition = {
  type: "spring",
  stiffness: 170,
  damping: 24,
  mass: 1,
};

/** Dengeli: kart kaldirma, katman kaymasi. */
export const SPRING_LIFT: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 26,
  mass: 0.85,
};

/** Hizli ve kontrollu: imlec takibi, aktif durum isareti. */
export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.55,
};

/** Imlec takibi icin yumusatma (useSpring ile kullanilir). */
export const TILT_SPRING = { stiffness: 260, damping: 28, mass: 0.6 } as const;

/** Hareket kapaliyken kullanilacak "aninda" gecis. */
export const NO_MOTION: Transition = { duration: 0 };

/** Reduced-motion durumuna gore gecis secer. */
export function springFor(reduced: boolean | null, transition: Transition): Transition {
  return reduced ? NO_MOTION : transition;
}
