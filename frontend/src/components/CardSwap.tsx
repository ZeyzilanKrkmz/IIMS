import { useState, type ReactNode } from "react";
import { motion, useReducedMotion, type PanInfo } from "motion/react";
import styles from "./CardSwap.module.css";
import { Button } from "./Button";
import { SPRING_LIFT, springFor } from "@/lib/motion";

export interface CardSwapProps<T> {
  items: T[];
  getKey: (item: T) => string;
  /** Kart icerigi. `isFront` yalnizca gorsel vurgu icindir. */
  renderCard: (item: T, isFront: boolean) => ReactNode;
  /** Deste icin erisilebilir ad. */
  label: string;
  ariaRoleDescription?: string;
  /** Sayac metni; verilmezse "n / toplam" yazilir. */
  caption?: (item: T, index: number, count: number) => string;
  /**
   * Derinlik yogunlugu - s.10 "her ogeyi ayni oranda sallama":
   * `deep` ogrenci panelinde, `calm` komisyon/yonetici tarafinda.
   */
  depth?: "deep" | "calm";
  /** Surukleyerek gecis (fizik: hiz + mesafe esigi). */
  draggable?: boolean;
  index?: number;
  onIndexChange?: (index: number) => void;
  prevLabel?: string;
  nextLabel?: string;
  /**
   * Butonlarin erisilebilir adlari. Gorunen metin kisa kalirken ekran okuyucu
   * NEYIN ilerledigini duyar ("Sonraki belge" gibi). Sentezlenmez: cagiran
   * taraf alan adini verir.
   */
  prevAriaLabel?: string;
  nextAriaLabel?: string;
}

/** Suruklemenin kart degistirmesi icin gereken mesafe (px) ve hiz (px/s). */
const DRAG_DISTANCE = 90;
const DRAG_VELOCITY = 420;

/**
 * Katmanli kart destesi (docs/DESIGN.md s.10 CardSwap, s.14.5).
 *
 * Fizik: katman gecisleri yay (spring) ile cozulur; surukleme birakildiginda
 * karar yalnizca mesafeye degil ATILMA HIZINA da bakar - hizli kisa bir
 * firlatma da kart degistirir. Esik asilmazsa kart yayla yerine doner.
 *
 * Erisilebilirlik: otomatik dongu yok; onceki/sonraki butonlari ve ok tuslari
 * her zaman calisir; surukleme yalnizca ek bir yoldur ve reduced-motion
 * altinda kapanir. Deste icerigi cagiran tarafta liste olarak da sunulur.
 */
export function CardSwap<T>({
  items,
  getKey,
  renderCard,
  label,
  ariaRoleDescription = "kart destesi",
  caption,
  depth = "deep",
  draggable = false,
  index: controlledIndex,
  onIndexChange,
  prevLabel = "Önceki",
  nextLabel = "Sonraki",
  prevAriaLabel,
  nextAriaLabel,
}: CardSwapProps<T>) {
  const [internal, setInternal] = useState(0);
  const reduced = useReducedMotion();
  const count = items.length;
  const index = controlledIndex ?? internal;

  if (count === 0) return null;

  const setIndex = (next: number) => {
    const wrapped = (next + count) % count;
    if (controlledIndex === undefined) setInternal(wrapped);
    onIndexChange?.(wrapped);
  };

  const go = (delta: number) => setIndex(index + delta);

  const canDrag = draggable && !reduced && count > 1;

  function handleDragEnd(_: unknown, info: PanInfo) {
    const { offset, velocity } = info;
    const flung = Math.abs(velocity.x) > DRAG_VELOCITY;
    const dragged = Math.abs(offset.x) > DRAG_DISTANCE;
    if (!flung && !dragged) return;
    go(offset.x < 0 ? 1 : -1);
  }

  const active = items[index];
  // Derinlik basamaklari: `deep` daha belirgin 3D, `calm` daha sakin.
  const step = depth === "deep" ? { y: 16, scale: 0.055, rot: -4, z: -44 } : { y: 10, scale: 0.035, rot: -2, z: -26 };

  return (
    <div className={styles.wrap}>
      <div
        className={`${styles.stage} ${depth === "deep" ? styles.deep : styles.calm}`}
        role="group"
        aria-roledescription={ariaRoleDescription}
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(-1);
          }
        }}
      >
        {items.map((item, i) => {
          const layer = (i - index + count) % count;
          const hidden = layer > 2;
          const isFront = layer === 0;

          return (
            <motion.article
              key={getKey(item)}
              className={[
                styles.card,
                isFront ? styles.cardFront : "",
                isFront && canDrag ? styles.draggable : "",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-hidden={!isFront}
              initial={false}
              animate={{
                y: layer * step.y,
                scale: 1 - layer * step.scale,
                rotateX: reduced ? 0 : layer * step.rot,
                z: reduced ? 0 : layer * step.z,
                opacity: hidden ? 0 : 1,
                zIndex: count - layer,
              }}
              transition={springFor(reduced, SPRING_LIFT)}
              style={{ pointerEvents: isFront ? "auto" : "none" }}
              drag={isFront && canDrag ? "x" : false}
              dragSnapToOrigin
              dragElastic={0.18}
              dragMomentum={false}
              onDragEnd={isFront && canDrag ? handleDragEnd : undefined}
            >
              {renderCard(item, isFront)}
            </motion.article>
          );
        })}
      </div>

      <div className={styles.controls}>
        <Button size="sm" variant="ghost" onClick={() => go(-1)} aria-label={prevAriaLabel ?? prevLabel}>
          ← {prevLabel}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => go(1)} aria-label={nextAriaLabel ?? nextLabel}>
          {nextLabel} →
        </Button>
        <span className={styles.counter} aria-live="polite">
          {caption ? caption(active, index, count) : `${index + 1} / ${count}`}
        </span>
        {canDrag && (
          <span className={styles.dragHint} aria-hidden="true">
            sürükleyerek de çevirebilirsiniz
          </span>
        )}
      </div>
    </div>
  );
}
