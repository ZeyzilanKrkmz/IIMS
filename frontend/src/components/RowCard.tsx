import type { CSSProperties, ReactNode } from "react";
import { motion, useReducedMotion, type MotionStyle } from "motion/react";
import styles from "./RowCard.module.css";
import { SPRING_LIFT, springFor } from "@/lib/motion";

export function RowCardList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={[styles.list, className].filter(Boolean).join(" ")}>{children}</div>;
}

export interface RowCardProps {
  children: ReactNode;
  /** Satir icin grid kolon tanimi (ornek: "1fr auto auto"). */
  columns?: string;
  onClick?: () => void;
  ink?: boolean;
  ariaLabel?: string;
}

/**
 * Liste satiri: klasik ayirici cizgi yerine bagimsiz bir mini kart. Imlec
 * uzerine geldiginde hafifce one cikar (scale + z yukselmesi + daha derin
 * golge), boylece hangi satirda oldugu golgeden de anlasilir.
 *
 * Yukselme yalnizca gercekten tiklanabilir satirlarda uygulanir (s.8: hover
 * yalnizca interaktif yuzeyde). `prefers-reduced-motion` altinda yukselme
 * kalkar, odak halkasi ve golge farki kalir.
 */
export function RowCard({ children, columns, onClick, ink = false, ariaLabel }: RowCardProps) {
  const reduced = useReducedMotion();
  // CSS ozel degiskeni; motion ve React farkli style tipleri bekledigi icin
  // kullanim yerinde daraltilir.
  const style = { "--row-cols": columns ?? "1fr auto" } as CSSProperties;
  const classes = [styles.row, ink ? styles.ink : "", onClick ? styles.interactive : ""]
    .filter(Boolean)
    .join(" ");

  const motionProps = reduced
    ? {}
    : {
        whileHover: { scale: 1.015, y: -2, boxShadow: "var(--shadow-lift)" },
        whileTap: { scale: 0.995 },
        transition: springFor(reduced, SPRING_LIFT),
      };

  if (onClick) {
    return (
      <motion.button
        type="button"
        className={classes}
        style={style as MotionStyle}
        onClick={onClick}
        aria-label={ariaLabel}
        {...motionProps}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <div className={classes} style={style}>
      {children}
    </div>
  );
}
