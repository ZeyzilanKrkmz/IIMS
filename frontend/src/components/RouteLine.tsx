import styles from "./RouteLine.module.css";
import type { RouteStage, StageState } from "@/mock/workflow";

const STATE_VIEW: Record<StageState, { glyph: string; text: string }> = {
  done: { glyph: "✓", text: "Tamamlandı" },
  active: { glyph: "●", text: "Şu an burada" },
  blocked: { glyph: "✕", text: "Engelli" },
  upcoming: { glyph: "", text: "Sırada" },
  unknown: { glyph: "?", text: "Durum bilinmiyor" },
};

export interface RouteLineProps {
  stages: RouteStage[];
  /** Erisilebilir baslik (gorsel olmayan baglam). */
  ariaLabel?: string;
}

/**
 * Staj rotasi hatti (docs/DESIGN.md s.8).
 * Asama durumu metinle de verilir; renk tek gosterge degildir. "unknown"
 * asamalar sahte ilerleme ile doldurulmaz, acikca bilinmiyor diye isaretlenir.
 */
export function RouteLine({ stages, ariaLabel = "Staj rotası" }: RouteLineProps) {
  return (
    <div className={styles.wrap}>
      <ol className={styles.track} aria-label={ariaLabel}>
        {stages.map((stage, i) => {
          const view = STATE_VIEW[stage.state];
          const prev = i > 0 ? stages[i - 1] : null;
          const segDone = prev !== null && prev.state === "done";
          const segUnknown = stage.state === "unknown";

          const classes = [styles.step, styles[stage.state]];
          if (segDone && !segUnknown) classes.push(styles.segDone);
          if (segUnknown) classes.push(styles.segUnknown);

          return (
            <li key={stage.id} className={classes.join(" ")}>
              <span className={styles.node} aria-hidden="true">
                {view.glyph || i + 1}
              </span>
              <span className={styles.label}>{stage.label}</span>
              <span className={styles.stateText}>{view.text}</span>
              {stage.note && <span className={styles.note}>{stage.note}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
