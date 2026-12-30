import { useEffect, type ReactNode } from "react";
import { useAnimate, useReducedMotion } from "motion/react";

export interface ShakeProps {
  children: ReactNode;
  /**
   * Degeri her degistiginde titreme yeniden tetiklenir. Ayni hata ikinci kez
   * gonderildiginde de titremesi icin cagiran taraf bir sayac ekleyebilir.
   */
  trigger: string | number;
  /** Yalnizca gercekten gecersizken titret. */
  active: boolean;
  className?: string;
}

/** Sonen genlik: 8 -> 7 -> 5 -> 4 -> 2 -> 0 px */
const SHAKE_KEYFRAMES = [0, -8, 7, -5, 4, -2, 0];

/**
 * Dogrulama basarisiz oldugunda yatay eksende hizli sag-sol titresim.
 *
 * Hareket SADECE bir vurgudur: hatanin kendisi her zaman metin olarak da
 * yazilir ve `role="alert"` ile duyurulur, bu yuzden titremeyi goremeyen
 * kullanici bilgi kaybetmez. `prefers-reduced-motion` altinda titreme hic
 * calismaz; kirmizi kenarlik ve hata metni kalir.
 *
 * ONEMLI: sarmalayici DOM dugumu HER ZAMAN ayni kalir. Onceki surum titremeyi
 * `key` degistirerek yeniden tetikliyordu; bu, alt agaci yeniden kuruyor ve
 * icindeki input'un ODAGINI kaybettiriyordu (kullanici yazarken hata olusunca
 * yazmaya devam edemiyordu). Bu yuzden animasyon imperatif olarak ayni dugum
 * uzerinde calistirilir.
 */
export function Shake({ children, trigger, active, className }: ShakeProps) {
  const reduced = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    if (!active || reduced || !scope.current) return;
    animate(scope.current, { x: SHAKE_KEYFRAMES }, { duration: 0.42, ease: "easeOut" });
  }, [trigger, active, reduced, animate, scope]);

  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}
