import type { ReactNode } from "react";
import styles from "./Card.module.css";
import { Tilt3D } from "./Tilt3D";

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
  /**
   * Imlec takipli 3D egim (s.10). Yalnizca tiklanabilir kartlarda anlamlidir.
   * s.10 "her ogeyi ayni oranda sallama" geregi varsayilan KAPALI; karakterli
   * yuzeylerde (ogrenci paneli) acikca acilir.
   */
  tilt?: boolean;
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
  tilt = false,
}: CardProps) {
  const classes = [styles.card];
  if (tone === "ink") classes.push(styles.ink);
  if (accent) classes.push(styles.accent);
  if (flat) classes.push(styles.flat);
  if (tight) classes.push(styles.tight);
  if (onClick) classes.push(styles.interactive);
  if (className) classes.push(className);

  if (onClick) {
    const button = (
      <button type="button" className={classes.join(" ")} onClick={onClick} aria-label={ariaLabel}>
        {children}
      </button>
    );
    // Egim yalnizca gorsel bir katmandir: buton, klavye ve odak davranisi aynen
    // korunur, sarmalayici hicbir etkilesimi engellemez.
    return tilt ? (
      <Tilt3D max={6} lift={18} sceneClassName={styles.tiltScene}>
        {button}
      </Tilt3D>
    ) : (
      button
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
