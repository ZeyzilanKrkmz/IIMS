import type { ReactNode } from "react";
import styles from "./Section.module.css";

export interface SectionProps {
  /** Kucuk uppercase baglam etiketi (anlamli olmali, dekoratif degil). */
  eyebrow: string;
  title: string;
  /** Baslik satirinin saginda duran ek bilgi (metin ya da kucuk bir kontrol). */
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
}

export function Section({ eyebrow, title, aside, children, id }: SectionProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section className={styles.section} aria-labelledby={headingId} id={id}>
      <div className={styles.head}>
        <span className={`${styles.eyebrow} hud-mark`}>{eyebrow}</span>
        <h2 className={styles.title} id={headingId}>
          {title}
        </h2>
        <span className={styles.rule} aria-hidden="true" />
        {aside && <span className={styles.aside}>{aside}</span>}
      </div>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

export interface EmptyStateProps {
  title: string;
  /** Neden bos oldugu ACIKCA yazilir (docs/DESIGN.md s.9.13). */
  children: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className={`${styles.empty} hud-corners`}>
      <p className={styles.emptyTitle}>{title}</p>
      <div className={styles.emptyBody}>{children}</div>
      {action && <div className={styles.emptyAction}>{action}</div>}
    </div>
  );
}
