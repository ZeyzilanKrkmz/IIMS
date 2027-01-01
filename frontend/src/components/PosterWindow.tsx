import { useId, type ReactNode } from "react";
import type { MotionValue } from "motion/react";
import styles from "./PosterWindow.module.css";
import { CampusScene } from "./CampusPoster";

export interface PosterWindowProps {
  /** Pencere olarak kesilecek harfler, orn. "BAUN". Kisa tutun (2-5 harf). */
  letters: string;
  /** Alan rengi varyanti. Hepsi mevcut marka token'larindan gelir. */
  tone?: "ink" | "teal" | "cobalt";
  /** Sol ustteki etiket. */
  topLabel?: ReactNode;
  /** Sag alttaki etiket. */
  bottomLabel?: ReactNode;
  /**
   * Erisilebilir ad. Harfler <text> olarak cizilse de maske icinde oldugu icin
   * ekran okuyucuya guvenilir sekilde ulasmaz; bu yuzden ayrica yazilir.
   */
  ariaLabel: string;
  /**
   * Cerceveye sigdirma bicimi.
   *
   * `slice` (varsayilan): gorsel cerceveyi DOLDURUR, tasan kisim kirpilir -
   * afisteki "kenardan tasan harf" karakteri budur.
   * `meet`: gorselin TAMAMI sigar, artan yer alan rengiyle dolar. Cercevenin
   * en-boy orani sahneninkinden (900x560) cok farkliysa gerekir: dar ve uzun
   * bir telefon ekraninda `slice` harflerin yalnizca ortasini birakiyor ve
   * kelime okunmaz oluyordu.
   */
  fit?: "slice" | "meet";
  /** Sahne paralaksi icin yumusatilmis imlec konumu (-0.5 .. 0.5). */
  px?: MotionValue<number>;
  py?: MotionValue<number>;
  className?: string;
}

/** Sahnenin kendi viewBox'i. */
const VB_W = 900;
const VB_H = 560;

/**
 * Duz renk alani + dev harf pencereleri + kose etiketleri.
 *
 * Gorsel yalnizca harflerin ICINDEN gorunur; disarida tek bir duz marka rengi
 * kalir. Harf boyu harf SAYISINA gore hesaplanir, boylece "BAUN" da "KR" de
 * cerceveyi ayni gucte doldurur ve kenarlardan tasar.
 *
 * Gorsel kaynak gercek bir fotograf degildir: projenin kendi vektorel kampus
 * sahnesidir (AGENTS.md: repoda gercek fotograf/PII tutulmaz).
 */
export function PosterWindow({
  letters,
  tone = "ink",
  topLabel,
  bottomLabel,
  ariaLabel,
  fit = "slice",
  px,
  py,
  className,
}: PosterWindowProps) {
  const maskId = useId();

  /*
   * Afisteki kompozisyon: harfler cerceveyi DOLDURUR ve kenarlardan tasar;
   * renk alani yalnizca harflerin bosluklarinda gorunur.
   *
   * Harf boyu, satir basina harf sayisindan ve ortalama harf genisliginden
   * hesaplanir; `textLength` ile GERDIRILMEZ. Gerdirme denendi ve harf
   * formlarini plakaya cevirip okunmaz hale getirdi. Dogal oranda buyutulup
   * kirpilmasina izin vermek afisteki gorunumu veriyor.
   */
  /*
   * Harfler TEK SATIR. Iki satir denendi: bu yatay cerceveye (900x560)
   * sigmadigi icin satirlar ust uste binip harfleri taninmaz hale getirdi.
   * Boyut once genislige gore hesaplanir (display font'un ExtraBold kesiminde
   * harf basina ~0.60em), sonra yukseklige gore sinirlanir.
   */
  const count = Math.max([...letters].length, 1);
  /*
   * 0.66: display font'un ExtraBold kesiminde harf basina ortalama yer (em).
   * 0.94: kenarlarda pay - 0.60 katsayisiyla son harf cerceveden kesiliyordu.
   */
  const size = Math.min((VB_W * 0.94) / (count * 0.66), VB_H);

  return (
    <div
      className={[styles.frame, styles[tone], className].filter(Boolean).join(" ")}
      role="img"
      aria-label={ariaLabel}
    >
      <svg
        className={styles.svg}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio={`xMidYMid ${fit}`}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          {/*
            Maske: siyah = gizli, beyaz = gorunur. Harfler beyaz cizildigi icin
            sahne YALNIZCA harflerin icinde gorunur.
          */}
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={VB_W} height={VB_H}>
            <rect x="0" y="0" width={VB_W} height={VB_H} fill="black" />
            <text
              className={styles.letters}
              x={VB_W / 2}
              y={VB_H / 2}
              fontSize={size}
              fill="white"
            >
              {letters}
            </text>
          </mask>
        </defs>

        {/* Alan rengi: harflerin disinda kalan her sey */}
        <rect className={styles.field} x="0" y="0" width={VB_W} height={VB_H} />

        {/*
          Sahne yalnizca harflerin icinde gorunur. Mimari bant YUKARI kaydirilir,
          boylece ust harf satiri da bos gokyuzune degil binaya denk gelir.
          Olcek bilerek dusuk tutulur: fazla buyutuldugunde sahnenin genis duz
          alanlari harf siluetini yutuyor ve harfler okunmaz oluyordu.
        */}
        <g mask={`url(#${maskId})`}>
          <g transform="translate(0 -118) scale(1.12)">
            <CampusScene px={px} py={py} />
          </g>
        </g>
        {/* Harf pencerelerinin neon konturu (maskedeki metinle ayni geometri) */}
        <text
          className={`${styles.letters} ${styles.rim}`}
          x={VB_W / 2}
          y={VB_H / 2}
          fontSize={size}
        >
          {letters}
        </text>
      </svg>

      {(topLabel || bottomLabel) && (
        <div className={styles.labels} aria-hidden="true">
          <div className={styles.topLabel}>{topLabel}</div>
          <div />
          <div className={styles.bottomLabel}>{bottomLabel}</div>
        </div>
      )}
    </div>
  );
}

/** Etiket satiri: baslik + altinda kucuk not. */
export function PosterLabel({ title, note }: { title: string; note?: string }) {
  return (
    <>
      <p className={styles.labelText}>{title}</p>
      {note && <p className={styles.labelNote}>{note}</p>}
    </>
  );
}
