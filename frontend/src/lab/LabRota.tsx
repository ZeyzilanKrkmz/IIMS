/*
 * LabRota - immersive, scroll-tabanli staj rotasi deneyi (panel DEGIL).
 *
 * - Sol kenardaki rota rayi scroll ile cizilir (useScroll -> pathLength) ve
 *   uzerindeki asit nokta scroll konumunu izler.
 * - Hero motifi pointer'i yumusak yaylarla takip eder (parallax).
 * - Asamalar goruntuye girince bir kez ortaya cikar (whileInView, once).
 * - prefers-reduced-motion: cizim tam dolu, parallax ve staging kapali.
 *
 * Veri sentetik demodur; gercek bir ogrencinin ilerlemesi degildir.
 */
import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValue,
} from "motion/react";
import { DURATION, EASE_STANDARD } from "../lib/motion";

interface Stage {
  readonly num: string;
  readonly kicker: string;
  readonly title: string;
  readonly body: string;
  readonly chip: string;
}

const STAGES: readonly Stage[] = [
  {
    num: "01",
    kicker: "BAŞLANGIÇ",
    title: "Staj yerini seç ve onaya gönder",
    body: "Kurumu, tarihleri ve pozisyonu girersin. Sistem takvim ve uygunluk on kontrolunu yapar; karar degil, yon gosterir.",
    chip: "Ogrenci adimi",
  },
  {
    num: "02",
    kicker: "BELGE",
    title: "EK-1 formunu yükle",
    body: "Imzali ve kaseli EK-1'i yuklersin. Bu adim komisyon surecinin resmi baslangicidir; eksik alanlar aninda isaretlenir.",
    chip: "Kritik adim",
  },
  {
    num: "03",
    kicker: "ÖN DENETİM",
    title: "AI belgeyi ön denetimden geçirir",
    body: "Otomatik denetim kurallari belgeni tarar ve komisyona bir gosterge sunar. Bu bir karar degildir; baglayici olan komisyondur.",
    chip: "Karar destegi",
  },
  {
    num: "04",
    kicker: "KARAR",
    title: "Komisyon kabul veya ret verir",
    body: "Nihai yetki komisyondadir. AI sonucu yalnizca yardimci kanittir; kabul/ret ve durum gecisleri insan onayiyla olur.",
    chip: "Komisyon adimi",
  },
];

export function LabRota() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();

  // Rota rayi: scroll ilerlemesiyle cizilir.
  const draw = useSpring(scrollYProgress, { stiffness: 80, damping: 24, restDelta: 0.001 });
  const dotY = useTransform(draw, [0, 1], [4, 996]);

  // Hero pointer parallax.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const mx = useSpring(px, { stiffness: 120, damping: 20 });
  const my = useSpring(py, { stiffness: 120, damping: 20 });
  const motifRef = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent) => {
    if (reduce) return;
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    px.set(nx * 26);
    py.set(ny * 26);
  };

  return (
    <div className="lab-rota" onMouseMove={onMove}>
      {/* Sol kenar rota rayi - scroll ile cizilir */}
      <div className="lab-rail" aria-hidden="true">
        <svg viewBox="0 0 40 1000" preserveAspectRatio="none">
          <path className="lab-rail__track" d="M20 0 V1000" />
          {reduce ? (
            <path className="lab-rail__draw" d="M20 0 V1000" />
          ) : (
            <motion.path className="lab-rail__draw" d="M20 0 V1000" style={{ pathLength: draw }} />
          )}
          <motion.circle className="lab-rail__dot" cx="20" r="5" style={{ cy: dotY }} />
        </svg>
      </div>

      {/* HERO */}
      <section className="lab-hero">
        <motion.div
          ref={motifRef}
          className="lab-hero__motif"
          style={reduce ? undefined : { x: mx, y: my }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 200 200" fill="none" stroke="currentColor">
            <circle cx="100" cy="100" r="88" stroke="var(--lab-line-strong)" strokeWidth="1" />
            <circle cx="100" cy="100" r="60" stroke="var(--lab-line)" strokeWidth="1" />
            <path d="M30 150 L95 95" stroke="var(--lab-cobalt)" strokeWidth="2" strokeLinecap="round" />
            <path d="M95 95 L150 55" stroke="var(--lab-cobalt)" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 6" />
            <circle cx="30" cy="150" r="6" fill="var(--lab-cobalt)" stroke="none" />
            <circle cx="95" cy="95" r="7" fill="var(--lab-acid)" stroke="none" />
            <circle cx="150" cy="55" r="6" fill="none" stroke="var(--lab-ink)" strokeWidth="2" />
            <path d="M150 40 v-14 M150 40 h14" stroke="var(--lab-ink)" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </motion.div>

        <motion.p
          className="lab-hero__kicker"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.base, ease: EASE_STANDARD }}
        >
          Staj yolculuğu / dört aşama
        </motion.p>

        <h1 className="lab-hero__title">
          <motion.span
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.expressive, ease: EASE_STANDARD, delay: 0.05 }}
          >
            Nereden
          </motion.span>
          <motion.span
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.expressive, ease: EASE_STANDARD, delay: 0.12 }}
          >
            <em>başlıyorsun?</em>
          </motion.span>
        </h1>

        <motion.p
          className="lab-hero__lead"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: DURATION.expressive, delay: 0.25 }}
        >
          Asagi kaydir: soldaki rota rayi seninle birlikte cizilir. Her asama,
          staj surecinin gercek bir adimina karsilik gelir.
        </motion.p>

        {!reduce && (
          <motion.span
            className="lab-hero__scroll"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            Kaydır
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3v10M4 9l4 4 4-4" />
            </svg>
          </motion.span>
        )}
      </section>

      {/* ASAMALAR */}
      {STAGES.map((s) => (
        <section className="lab-stage" key={s.num}>
          <motion.div
            className="lab-stage__num"
            initial={reduce ? false : { opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: DURATION.expressive, ease: EASE_STANDARD }}
          >
            {s.num}
            <b>{s.kicker}</b>
          </motion.div>

          <motion.div
            className="lab-stage__body"
            initial={reduce ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: DURATION.expressive, ease: EASE_STANDARD, delay: 0.08 }}
          >
            <h2>{s.title}</h2>
            <p>{s.body}</p>
            <span className="lab-chip">{s.chip}</span>
          </motion.div>
        </section>
      ))}

      <section className="lab-outro">
        <motion.h2
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: DURATION.expressive, ease: EASE_STANDARD }}
        >
          Rotanın sonu komisyonun kararı.
        </motion.h2>
        <p className="lab-outro__note">
          Bu ekran bir hareket/kompozisyon denemesidir. Tum adimlar ve metinler
          sentetik demodur; resmi surec dokumanlari baglayicidir.
        </p>
      </section>
    </div>
  );
}
