import { motion, useReducedMotion, type MotionValue, useTransform } from "motion/react";
import styles from "./CampusPoster.module.css";

/**
 * Posterize kampus illustrasyonu (afis referansindaki tema: posterize kum tasi
 * bina + bulut katmani + organik cizgi dokusu + on plan yapraklari).
 *
 * Tamamen vektorel ve projeye ozgudur; hicbir ucuncu taraf gorsel, bina
 * fotografi veya kurum markasi kopyalanmaz. Renkler YALNIZCA docs/DESIGN.md
 * s.4.1 paletinden gelir ve asit sarisi seyrek kullanilir.
 *
 * Derinlik (s.10): `px`/`py` verilirse katmanlar farkli hizlarda kayar
 * (bulutlar en cok, bina az, yapraklar ters yonde) - bu parallax, tek bir
 * duzlemi egmek yerine gercek bir katman derinligi hissi verir.
 *
 * Dekoratiftir: anlam tasimaz, bu yuzden aria-hidden'dir.
 */
export interface CampusPosterProps {
  /** -0.5..0.5 araliginda yatay imlec konumu (yumusatilmis). */
  px?: MotionValue<number>;
  /** -0.5..0.5 araliginda dikey imlec konumu (yumusatilmis). */
  py?: MotionValue<number>;
}

/**
 * Sahnenin KENDISI (SVG cocuklari). Kendi <svg> kokunu acmaz, boylece bir
 * maske icinde ya da baska bir viewBox altinda yeniden kullanilabilir
 * (bkz. PosterWindow). viewBox daima "0 0 900 560" varsayilir.
 */
export function CampusScene({ px, py }: CampusPosterProps = {}) {
  const reduced = useReducedMotion();
  // Katman basina farkli kayma genligi (px). Hareket azaltilmissa hepsi 0.
  const depth = (amount: number) => (reduced || !px || !py ? 0 : amount);
  const zero = useTransform(() => 0);
  const cloudX = useTransform(px ?? zero, (v) => v * depth(34));
  const cloudY = useTransform(py ?? zero, (v) => v * depth(16));
  const towerX = useTransform(px ?? zero, (v) => v * depth(16));
  const blockX = useTransform(px ?? zero, (v) => v * depth(9));
  const leafX = useTransform(px ?? zero, (v) => v * depth(-42));
  const leafY = useTransform(py ?? zero, (v) => v * depth(-18));
  // Revak kemerleri (alt kat)
  const archXs = Array.from({ length: 11 }, (_, i) => 84 + i * 68);
  // Ust kat pencereleri
  const winXs = Array.from({ length: 12 }, (_, i) => 88 + i * 62);
  // Isikli pencerelerin indeksleri - asit sarisi seyrek kalsin
  const litWindows = new Set([2, 7, 10]);

  return (
    <>
      {/* --- Gokyuzu --- */}
      <rect className={styles.sky} x="0" y="0" width="900" height="560" />
      <rect className={styles.skyTop} x="0" y="0" width="900" height="120" />

      {/* --- Yelpaze cizgi dokusu --- */}
      <g className={styles.lineArt}>
        {Array.from({ length: 6 }, (_, i) => (
          <path key={`fl-${i}`} d={`M-40 ${110 + i * 44} Q 140 ${16 + i * 44} 320 ${140 + i * 44}`} />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <path key={`fr-${i}`} d={`M940 ${96 + i * 44} Q 770 ${2 + i * 44} 600 ${126 + i * 44}`} />
        ))}
      </g>

      {/* --- Bulutlar (kulenin arkasinda) - en hizli kayan katman --- */}
      <motion.g style={{ x: cloudX, y: cloudY }}>
      <g className={styles.cloudShade}>
        <ellipse cx="330" cy="200" rx="165" ry="84" />
        <ellipse cx="585" cy="180" rx="175" ry="90" />
      </g>
      <g className={styles.cloud}>
        <ellipse cx="300" cy="212" rx="130" ry="68" />
        <ellipse cx="420" cy="166" rx="120" ry="76" />
        <ellipse cx="560" cy="150" rx="110" ry="70" />
        <ellipse cx="650" cy="206" rx="128" ry="66" />
        <ellipse cx="210" cy="238" rx="86" ry="46" />
        <ellipse cx="722" cy="240" rx="84" ry="44" />
      </g>
      </motion.g>

      {/* --- Merkez kule (orta hizda kayar) --- */}
      <motion.g style={{ x: towerX }}>
      {/* fener + sivri tepe */}
      <path className={styles.stoneShade} d="M432 74 L450 44 L468 74 Z" />
      <rect className={styles.stoneLit} x="436" y="74" width="28" height="30" />
      <rect className={styles.opening} x="444" y="82" width="12" height="18" />
      {/* mazgalli tac */}
      <rect className={styles.trim} x="398" y="104" width="104" height="16" />
      {[402, 424, 446, 468, 486].map((x) => (
        <rect key={`cr-${x}`} className={styles.trim} x={x} y="92" width="12" height="14" />
      ))}
      {/* kule govdesi: isik alan yuz + golge yuzu */}
      <rect className={styles.stoneLit} x="400" y="120" width="72" height="190" />
      <rect className={styles.stoneShade} x="472" y="120" width="30" height="190" />
      {/* kule silmesi */}
      <rect className={styles.trim} x="396" y="196" width="110" height="8" />
      {/* kule pencereleri */}
      {[138, 220, 262].map((y, i) => (
        <g key={`twr-${y}`}>
          <path
            className={i === 1 ? styles.openingLit : styles.opening}
            d={`M416 ${y + 40} L416 ${y + 16} A14 14 0 0 1 444 ${y + 16} L444 ${y + 40} Z`}
          />
          <path
            className={styles.openingDeep}
            d={`M478 ${y + 40} L478 ${y + 18} A9 9 0 0 1 496 ${y + 18} L496 ${y + 40} Z`}
          />
        </g>
      ))}

      </motion.g>

      {/* --- Ana govde (en yavas kayan katman) --- */}
      <motion.g style={{ x: blockX }}>
      {/* ust saçak / cornice */}
      <rect className={styles.trim} x="56" y="310" width="788" height="18" />
      <rect className={styles.trimAccent} x="56" y="328" width="788" height="4" />
      {/* ust kat: kum tasi yuzey */}
      <rect className={styles.stoneLit} x="64" y="332" width="772" height="96" />
      {/* sag kanat golgede kalir (isik soldan) */}
      <rect className={styles.stoneShade} x="640" y="332" width="196" height="96" />
      {/* ust kat kemerli pencereleri */}
      {winXs.map((x, i) => (
        <path
          key={`w-${x}`}
          className={litWindows.has(i) ? styles.openingLit : styles.opening}
          d={`M${x} 414 L${x} 378 A17 17 0 0 1 ${x + 34} 378 L${x + 34} 414 Z`}
        />
      ))}

      {/* alt kat silmesi */}
      <rect className={styles.trim} x="56" y="428" width="788" height="14" />
      {/* alt kat: revak */}
      <rect className={styles.stoneShade} x="64" y="442" width="772" height="68" />
      {archXs.map((x) => (
        <path
          key={`a-${x}`}
          className={styles.openingDeep}
          d={`M${x} 510 L${x} 478 A24 24 0 0 1 ${x + 48} 478 L${x + 48} 510 Z`}
        />
      ))}

      </motion.g>

      {/* --- Zemin --- */}
      <rect className={styles.ground} x="0" y="510" width="900" height="50" />
      <rect className={styles.groundFore} x="0" y="534" width="900" height="26" />

      {/* --- On plan yapraklari: ters yonde kayar, bu yuzden en "yakin" durur --- */}
      <motion.g style={{ x: leafX, y: leafY }}>
      <g>
        <path className={styles.leafDeep} d="M-10 560 C 30 506 96 492 140 516 C 100 556 36 566 -10 560 Z" />
        <path className={styles.leafAcid} d="M6 558 C 30 512 84 478 132 480 C 122 530 76 560 6 558 Z" />
        <path className={styles.leafVein} d="M20 552 C 54 524 94 500 126 486" />
        <path className={styles.leafSlate} d="M-10 512 C 22 484 64 472 90 478 C 66 516 24 526 -10 512 Z" />
      </g>

      {/* --- On plan yapraklari (sag) --- */}
      <g>
        <path className={styles.leafSlate} d="M910 560 C 870 504 804 490 760 514 C 800 556 864 566 910 560 Z" />
        <path className={styles.leafDeep} d="M894 558 C 870 510 816 476 768 478 C 778 528 824 558 894 558 Z" />
        <path className={styles.leafVein} d="M880 552 C 846 524 806 500 774 486" />
        <path className={styles.leafAcid} d="M910 506 C 880 478 838 466 812 472 C 836 510 878 520 910 506 Z" />
      </g>
      </motion.g>
    </>
  );
}

/** Sahneyi kendi <svg> kokuyla saran, dogrudan yerlestirilebilir poster. */
export function CampusPoster(props: CampusPosterProps = {}) {
  return (
    <svg
      className={styles.svg}
      viewBox="0 0 900 560"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <CampusScene {...props} />
    </svg>
  );
}
