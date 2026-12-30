/*
 * Button (DESIGN 8): primary / secondary / ghost / destructive.
 * Durumlar: hover, pressed, focus, disabled, loading (CSS + Framer Motion).
 * Basari sunucu yanitina baglidir; loading tek basina basari gostermez (DESIGN 10).
 */
import { type ReactNode, forwardRef } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { DURATION } from "../lib/motion";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "ref" | "children"> {
  variant?: ButtonVariant;
  loading?: boolean;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", loading = false, disabled, children, className, ...rest },
  ref,
) {
  const reduce = useReducedMotion();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      ref={ref}
      type="button"
      className={`btn btn--${variant}${className ? ` ${className}` : ""}`}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={reduce || isDisabled ? undefined : { scale: 0.97 }}
      transition={{ duration: DURATION.instant }}
      {...rest}
    >
      {loading && <span className="btn__spinner" aria-hidden="true" />}
      <span>{children}</span>
    </motion.button>
  );
});
