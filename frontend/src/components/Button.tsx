import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  loading?: boolean;
  errored?: boolean;
  block?: boolean;
  children: ReactNode;
}

/**
 * Temel buton (docs/DESIGN.md s.8).
 * `loading` sadece istegin surdugunu gosterir; basari DAIMA sunucu yanitina baglidir
 * (s.1.6: islev hazir degilse yaniltici basari gosterme).
 */
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  errored = false,
  block = false,
  disabled,
  children,
  className,
  ...rest
}: ButtonProps) {
  const classes = [styles.btn, styles[variant]];
  if (size === "sm") classes.push(styles.sm);
  if (block) classes.push(styles.block);
  if (errored) classes.push(styles.errored);
  if (className) classes.push(className);

  return (
    <button
      type="button"
      className={classes.join(" ")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
}
