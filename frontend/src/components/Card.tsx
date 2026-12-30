/*
 * Card (DESIGN 8): bilgi / one cikan islem / belge.
 * Yalnizca tiklanabilir kartta interaktif hover (DESIGN 8).
 */
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { riseIn, baseTransition } from "../lib/motion";

interface CardProps {
  children: ReactNode;
  /** One cikan islem karti icin daha belirgin yuzey. */
  featured?: boolean;
  /** Tiklanabilirse hover kaldirma etkinlesir. */
  interactive?: boolean;
  as?: "div" | "li" | "article" | "section";
  className?: string;
}

export function Card({
  children,
  featured = false,
  interactive = false,
  as = "div",
  className,
}: CardProps) {
  const reduce = useReducedMotion();
  const MotionTag = motion[as];

  return (
    <MotionTag
      className={`card${featured ? " card--featured" : ""}${
        interactive ? " card--interactive" : ""
      }${className ? ` ${className}` : ""}`}
      variants={riseIn}
      transition={baseTransition}
      whileHover={interactive && !reduce ? { y: -4 } : undefined}
    >
      {children}
    </MotionTag>
  );
}
