import type { ReactNode } from "react";
import styles from "./AnimatedGradientText.module.css";

export interface AnimatedGradientTextProps {
  children: ReactNode;
  /** Gradient kaydirma suresi. Arka plan genisligine bagli; saf "sure" degildir. */
  speed?: string;
}

/**
 * Ogrenci basligi icin sinirli gradient metin (docs/DESIGN.md s.10).
 * Metin gercek metin olarak kalir (ekran okuyucu ve secim calisir);
 * reduced-motion'da sabit markalı renge duser.
 */
export function AnimatedGradientText({ children, speed = "9s" }: AnimatedGradientTextProps) {
  return (
    <span className={styles.grad} style={{ ["--grad-speed" as string]: speed }}>
      {children}
    </span>
  );
}
