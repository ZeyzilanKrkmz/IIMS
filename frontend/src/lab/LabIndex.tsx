/*
 * LabIndex - deney kapagi. Panel degil: editorial bir giris + deneylere kartlar.
 * Kartlar pointer'i takip eden bir glow tasir (reduced-motion'da statik).
 */
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { DURATION, EASE_STANDARD } from "../lib/motion";

interface LabExperiment {
  readonly to: string;
  readonly index: string;
  readonly title: string;
  readonly desc: string;
}

const EXPERIMENTS: readonly LabExperiment[] = [
  {
    to: "/lab/rota",
    index: "01 / HAREKET",
    title: "Rota",
    desc: "Staj yolculugunu kaydirmayla cizilen bir rota rayinda anlatan, afis olceginde immersive bir ekran. Framer Motion ile scroll-bagli cizim ve pointer parallax.",
  },
  {
    to: "/lab/akis",
    index: "02 / VERİ",
    title: "Akış",
    desc: "Haftalik belge yogunlugunu jenerik yigin-cubuk yerine tek-hue bir sirt grafigiyle gosteren ozgun veri gorsellestirme denemesi. Tablo gorunumu ve hover ile.",
  },
];

export function LabIndex() {
  const reduce = useReducedMotion();

  const track = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (reduce) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <section className="lab-index">
      <motion.p
        className="lab-index__eyebrow"
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
      >
        Tasarım laboratuvarı
      </motion.p>

      <motion.h1
        className="lab-index__title"
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION.expressive, ease: EASE_STANDARD, delay: 0.05 }}
      >
        Kurallara değil, <em>karaktere</em> göre.
      </motion.h1>

      <motion.p
        className="lab-index__lead"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: DURATION.expressive, delay: 0.15 }}
      >
        Burasi panel kalibina ve kurumsal sablona bagli olmayan bir deney alani.
        Ayni Kampus Rotasi dilini (murekkep mavisi, kobalt, asit sarisi, Manrope)
        alir ve onu afis, teknik cizim ve hareketle uca tasir. Tum veriler
        sentetik demodur.
      </motion.p>

      <ul className="lab-cards">
        {EXPERIMENTS.map((x, i) => (
          <motion.li
            key={x.to}
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.expressive, ease: EASE_STANDARD, delay: 0.2 + i * 0.08 }}
          >
            <Link className="lab-card" to={x.to} onMouseMove={track}>
              <span className="lab-card__glow" aria-hidden="true" />
              <span className="lab-card__index">{x.index}</span>
              <h2 className="lab-card__title">{x.title}</h2>
              <p className="lab-card__desc">{x.desc}</p>
              <span className="lab-card__go">
                Deneyi aç
                <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 8h9M9 4l4 4-4 4" />
                </svg>
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
