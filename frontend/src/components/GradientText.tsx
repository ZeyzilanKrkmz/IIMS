/*
 * GradientText (DESIGN 10): öğrenci başlığında sınırlı animated gradient
 * (ink -> cobalt -> teal). reduced-motion'da sabit renk; her karede okunur.
 * Fikir Magic UI Animated Gradient Text'ten uyarlandı (birebir kopya değil,
 * DESIGN 11); kullanıcı kendi prompt/kodunu verirse burası değiştirilecek SLOT.
 */
import type { ReactNode } from "react";
import { useReducedMotion } from "motion/react";

interface GradientTextProps {
  children: ReactNode;
}

export function GradientText({ children }: GradientTextProps) {
  const reduce = useReducedMotion();
  return (
    <span className={`gradient-text${reduce ? " gradient-text--static" : ""}`}>
      {children}
    </span>
  );
}
