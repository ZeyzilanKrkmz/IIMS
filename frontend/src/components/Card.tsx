import type { ReactNode } from "react";
import styles from "./Card.module.css";

export interface CardProps {
  children: ReactNode;
  /** Tiklanabilir kart: yalnizca bu durumda hover/kaldirma uygulanir. */
  onClick?: () => void;
  tone?: "default" | "ink";
  accent?: boolean;
  flat?: boolean;
  tight?: boolean;
  className?: string;
  /** Tiklanabilir kart icin erisilebilir ad. */
  ariaLabel?: string;
}

export function Card({
  children,
  onClick,
  tone = "default",
  accent = false,
  flat = false,
  tight = false,
  className,
  ariaLabel,
}: CardProps) {
  const classes = [styles.card];
  if (tone === "ink") classes.push(styles.ink);
  if (accent) classes.push(styles.accent);
  if (flat) classes.push(styles.flat);
  if (tight) classes.push(styles.tight);
  if (onClick) classes.push(styles.interactive);
  if (className) classes.push(className);

  if (onClick) {
    return (
      <button type="button" className={classes.join(" ")} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </button>
    );
  }
  return <div className={classes.join(" ")}>{children}</div>;
}

export function CardHeader({ children }: { children: ReactNode }) {
  return <div className={styles.header}>{children}</div>;
}

export function CardTitle({ children, subtitle }: { children: ReactNode; subtitle?: string }) {
  return (
    <div>
      <h3 className={styles.title}>{children}</h3>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
    </div>
  );
}
