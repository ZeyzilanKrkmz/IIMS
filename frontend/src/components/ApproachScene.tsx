import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./ApproachScene.module.css";
import { AUDIT_BRANCH, FLOW_EDGES, FLOW_NODES, UNWIRED, flowNode } from "@/lib/flow";
import {
  BALIKESIR,
  LANDMASSES,
  TURKEY,
  ease,
  mix,
  progress,
  project,
  slerpLonLat,
  window4,
} from "@/lib/geo";

/**
 * Acilis sahnesi: evren -> gunes sistemi -> dunya -> Turkiye -> BAUN.
 *
 * Katmanlar bilgisayar muhendisligi diliyle anlatilir (adres uzayi,
 * cizelgeleyici, dugum agi, alt ag, uc dugum) ve uzerine teknik cizim / HUD
 * katmani binar: kose ayraclari, tarama cizgisi, olcu cizgileri, gercek kamera
 * okumasi.
 *
 * NE DEGILDIR: gercek bir harita, uydu goruntusu, konum servisi ya da sistem
 * olcumu degildir. Tamamen dekoratif, projenin kendi kaba vektorel
 * konturlarindan (src/lib/geo.ts) canvas uzerine cizilen bir gecistir.
 * HUD'daki sayilar SAHNENIN KENDI kamera degerleridir (boylam/enlem/olcek) ve
 * Turkiye konturunun gercek kose sayisidir; uydurma olcum veya sistem durumu
 * gosterilmez. Hicbir is kurali, olcum veya karar bu sahneden turetilmez;
 * sahne atlanirsa HICBIR bilgi kaybolmaz.
 *
 * ERISILEBILIRLIK:
 * - `prefers-reduced-motion: reduce` secili kullanicida sahne HIC calismaz
 *   (cagiran taraf hic takmaz, bkz. Landing).
 * - Canvas ve HUD yazilari `aria-hidden`: altta duran afis ekran okuyucuya
 *   zaten acik, sahne onu tekrar etmez.
 * - Her an gorunur ve odaklanabilir bir "Atla" dugmesi vardir; Esc de atlar.
 */

/**
 * Sahnenin toplam suresi (ms).
 *
 * 6800 -> 8500: katmanlara detay eklenince ayni tempoda okunacak sey cok
 * fazlaydi. 8500 -> 10200: sona YENI bir faz eklendi (surec hatti), kendi
 * basina ~2,2 sn. Onceki bes fazin mutlak suresi neredeyse korundu; farki
 * kapatmak icin evren ve sistem fazlarindan toplam ~0,4 sn kisaldi.
 * Sahne her halukarda atlanabilir.
 */
const DURATION = 10200;

/**
 * Faz sinirlari (normalize). TEK KAYNAK: hem `PHASES`, hem katman pencereleri,
 * hem de kamera ilerlemeleri bunlardan turer - sayilar iki yerde ayri
 * yazilmaz.
 */
const AT = {
  VOID: 0,
  SYSTEM: 0.13,
  EARTH: 0.32,
  TURKEY: 0.5,
  BAUN: 0.69,
  FLOW: 0.78,
} as const;

/**
 * UC KATMANLI ZAMANLAMA. Bir faz icinde once zemin, sonra cizgiler, en son
 * metin gelir; ucu de AYNI easing ailesini (`ease`, smoothstep) kullanir, bu
 * yuzden sahnede tek bir hareket karakteri vardir.
 */
const LAYER_DELAY = [0, 0.12, 0.3] as const;

/**
 * Hareket azaltmada cizilen tek karenin zamani: devre semasi tamamlanmis,
 * kapanis parlamasi (0.94) henuz baslamamis an.
 */
const STATIC_T = 0.93;

/** O karenin ekranda kalma suresi (ms). Okunacak kadar, bekletmeyecek kadar. */
const STATIC_HOLD = 2200;

/** Faz ici ilerlemeyi katmana gore geciktirip yumusatir. */
function layer(p: number, index: 0 | 1 | 2): number {
  return ease(progress(p, LAYER_DELAY[index], LAYER_DELAY[index] + 0.35));
}

interface Phase {
  /** Normalize baslangic zamani. */
  at: number;
  title: string;
  note: string;
  /** HUD'daki bilgisayar muhendisligi karsiligi. */
  term: string;
}

const PHASES: readonly Phase[] = [
  { at: AT.VOID, title: "Evren", note: "boş adres uzayı", term: "ADRES UZAYI" },
  {
    at: AT.SYSTEM,
    title: "Güneş sistemi",
    note: "üçüncü yörünge · sonsuz döngü",
    term: "ÇİZELGELEYİCİ",
  },
  { at: AT.EARTH, title: "Dünya", note: "düğüm ağı · paket yolu", term: "DÜĞÜM AĞI" },
  {
    at: AT.TURKEY,
    title: "Türkiye",
    note: `alt ağ · ${TURKEY.length - 1} köşeli kaba kontur`,
    term: "ALT AĞ",
  },
  { at: AT.BAUN, title: "Balıkesir", note: "BAÜN · uç düğüm", term: "UÇ DÜĞÜM" },
  {
    at: AT.FLOW,
    // "Kod icindeki gecis tablosu": resmi surec iddiasi DEGIL (bkz. lib/flow.ts).
    title: "Süreç hattı",
    note: "kod içindeki geçiş tablosu",
    term: "DURUM MAKİNESİ",
  } as Phase,
];

const ACID = "#34e39b";
const CYAN = "#5eead4";

/** Alt/ust sinirla kirpma. */
function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Sabit yildiz alani icin tohumlu rastgelelik: her acilista ayni gokyuzu. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Star {
  sx: number;
  sy: number;
  z: number;
  tint: number;
}

function makeStars(count: number, rnd: () => number): Star[] {
  const out: Star[] = [];
  for (let i = 0; i < count; i += 1) {
    // Merkeze cok yakin dogan yildizlar itmede cirkin sicriyor: halka icinde dogar.
    const a = rnd() * Math.PI * 2;
    const r = 0.18 + rnd() * 1.25;
    out.push({ sx: Math.cos(a) * r, sy: Math.sin(a) * r, z: 0.08 + rnd() * 0.92, tint: rnd() });
  }
  return out;
}

/** Takimyildiz = cizge: dugumler + kenarlar. Evren katmaninin CS motifi. */
interface Cluster {
  nodes: { sx: number; sy: number }[];
  edges: [number, number][];
  z: number;
  label: string;
}

function makeClusters(rnd: () => number): Cluster[] {
  const labels = ["G = (V, E)", "O(log n)", "depth-first", "heap", "π", "0xFF"];
  const out: Cluster[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = rnd() * Math.PI * 2;
    const r = 0.45 + rnd() * 0.85;
    const cxn = Math.cos(a) * r;
    const cyn = Math.sin(a) * r;
    const n = 4 + Math.floor(rnd() * 3);
    const nodes: { sx: number; sy: number }[] = [];
    for (let k = 0; k < n; k += 1) {
      nodes.push({ sx: cxn + (rnd() - 0.5) * 0.3, sy: cyn + (rnd() - 0.5) * 0.3 });
    }
    // Her dugum kendinden onceki rastgele bir dugume baglanir: bagli bir agac.
    const edges: [number, number][] = [];
    for (let k = 1; k < n; k += 1) edges.push([k, Math.floor(rnd() * k)]);
    out.push({ nodes, edges, z: 0.3 + rnd() * 0.6, label: labels[i] });
  }
  return out;
}

/** Evrende suzulen ikili basamak tozu. */
interface Glyph {
  sx: number;
  sy: number;
  z: number;
  ch: string;
}

function makeGlyphs(count: number, rnd: () => number): Glyph[] {
  const out: Glyph[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = rnd() * Math.PI * 2;
    const r = 0.25 + rnd() * 1.1;
    out.push({
      sx: Math.cos(a) * r,
      sy: Math.sin(a) * r,
      z: 0.12 + rnd() * 0.8,
      ch: rnd() > 0.5 ? "1" : "0",
    });
  }
  return out;
}

const RND = seeded(20261230);
const STARS = makeStars(520, RND);
const CLUSTERS = makeClusters(RND);
const GLYPHS = makeGlyphs(90, RND);

/** Gezegen yorungeleri: yariçap orani, boyut, renk. Olcekli degil, temsilidir. */
const PLANETS: readonly { r: number; size: number; color: string; angle: number }[] = [
  { r: 0.17, size: 2.2, color: "#8d8277", angle: 0.6 },
  { r: 0.27, size: 3.0, color: "#b09a7c", angle: 2.6 },
  { r: 0.38, size: 0, color: "", angle: 1.95 }, // Dunya: ayrica cizilir
  { r: 0.5, size: 2.6, color: "#9c6b5a", angle: 4.1 },
  { r: 0.68, size: 5.4, color: "#9a8f74", angle: 5.3 },
  { r: 0.86, size: 4.6, color: "#8fa0a6", angle: 2.0 },
];

const EARTH_ORBIT = PLANETS[2];

/**
 * Kuresel ag dugumleri. Dekoratif: gercek bir altyapi, sunucu ya da trafik
 * gostermez; yaylar Turkiye'de toplanir cunku kamera oraya gider.
 */
const HUB: readonly [number, number] = [35, 39];
const NET_NODES: readonly (readonly [number, number])[] = [
  [-74, 40.7],
  [-0.1, 51.5],
  [13.4, 52.5],
  [2.3, 48.9],
  [30, -1.3],
  [55.3, 25.3],
  [77.2, 28.6],
  [116.4, 39.9],
  [18.4, -33.9],
];

export interface ApproachSceneProps {
  /** Sahne bittiginde ya da atlandiginda cagirilir. */
  onDone: () => void;
  /**
   * Hareket azaltmada TEK kare. Sahne animasyon YAPMAZ: devre semasinin
   * bittigi an bir kez cizilir, kisa sure durur ve kapanir. Boylece hareketi
   * kapatan kullanici da sahnenin NE oldugunu gorur, ama hicbir sey kipirdamaz.
   */
  staticFrame?: boolean;
}

interface Readout {
  phase: number;
  lon: number;
  lat: number;
  scale: number;
}

export function ApproachScene({ onDone, staticFrame = false }: ApproachSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const [readout, setReadout] = useState<Readout>({ phase: 0, lon: -42, lat: 12, scale: 1 });
  const [closing, setClosing] = useState(false);

  /** Tek cikis yolu: iki kez cagrilmaz (hem Esc hem dugme basilirsa). */
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setClosing(true);
    // Statik karede CSS gecisleri zaten kapali; yine de bekleme kisaltilmaz ki
    // kapanis her iki yolda da ayni kod uzerinden gitsin.
    window.setTimeout(onDone, 420);
  }, [onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    /*
     * 2B baglam alinamayabilir (canvas kapali / politika). O durumda CIZIM
     * atlanir ama ZAMANLAMA aynen isler: aksi halde sahne hic kapanmaz ve
     * kullanici bos bir ortunun arkasinda, yalnizca Atla dugmesiyle kalirdi.
     */
    const ctx = canvas.getContext("2d");

    let raf = 0;
    let start = 0;
    let w = 0;
    let h = 0;
    let lastPush = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const stars = STARS.map((s) => ({ ...s }));
    const glyphs = GLYPHS.map((g) => ({ ...g }));

    /*
     * HAREKET AZALTMA: dongu hic kurulmaz. Devre semasinin tamamlandigi an
     * (STATIC_T) bir kez cizilir, okunacak kadar beklenir ve kapanir. Atla
     * dugmesi yine calisir.
     */
    if (staticFrame) {
      if (ctx) {
        const cam = draw(ctx, w, h, STATIC_T, stars, glyphs);
        let idx = 0;
        for (let i = 0; i < PHASES.length; i += 1) if (STATIC_T >= PHASES[i].at) idx = i;
        setReadout({ phase: idx, lon: cam.lon, lat: cam.lat, scale: cam.scale });
      }
      const hold = window.setTimeout(finish, STATIC_HOLD);
      const redraw = () => {
        resize();
        if (ctx) draw(ctx, w, h, STATIC_T, stars, glyphs);
      };
      window.addEventListener("resize", redraw);
      return () => {
        window.clearTimeout(hold);
        window.removeEventListener("resize", redraw);
        window.removeEventListener("resize", resize);
      };
    }

    const frame = (now: number) => {
      if (!start) start = now;
      const t = Math.min((now - start) / DURATION, 1);
      const cam = ctx ? draw(ctx, w, h, t, stars, glyphs) : null;

      // HUD okumasi ~10 fps: her karede React'i yeniden cizdirmeye gerek yok.
      if (cam && now - lastPush > 95) {
        lastPush = now;
        let idx = 0;
        for (let i = 0; i < PHASES.length; i += 1) if (t >= PHASES[i].at) idx = i;
        setReadout({ phase: idx, lon: cam.lon, lat: cam.lat, scale: cam.scale });
      }

      if (t >= 1) {
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [finish, staticFrame]);

  const phase = PHASES[readout.phase];
  const lonLabel = `${Math.abs(readout.lon).toFixed(2)}° ${readout.lon >= 0 ? "D" : "B"}`;
  const latLabel = `${Math.abs(readout.lat).toFixed(2)}° ${readout.lat >= 0 ? "K" : "G"}`;

  /*
   * DIKKAT: aria-hidden KOKE konmaz. Bir ara denendi ve "Atla" dugmesini de
   * erisilebilirlik agacindan dusurdu: aria-hidden bir ustte oldugunda
   * alttaki aria-hidden="false" onu geri getirmez. Dekoratif parcalarin her
   * biri AYRI AYRI gizlenir, dugme acikta kalir.
   */
  return (
    <div className={`${styles.scene} ${closing ? styles.closing : ""}`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

      {/* Sinematik cerceve: acilista iner, kapanista cekilir */}
      <div className={`${styles.bar} ${styles.barTop}`} aria-hidden="true" />
      <div className={`${styles.bar} ${styles.barBottom}`} aria-hidden="true" />
      <div className={styles.vignette} aria-hidden="true" />

      {/* HUD kose ayraclari - faz degisiminde yeniden canlanir */}
      <div key={readout.phase} className={styles.reticle} aria-hidden="true">
        <i className={styles.tl} />
        <i className={styles.tr} />
        <i className={styles.bl} />
        <i className={styles.br} />
      </div>

      <p className={styles.hudLeft} aria-hidden="true">
        <span className={styles.hudIndex}>
          {String(readout.phase + 1).padStart(2, "0")} / {String(PHASES.length).padStart(2, "0")}
        </span>
        <span className={styles.hudTerm}>{phase.term}</span>
      </p>

      {/*
        Sag okuma faza gore degisir. Son fazda kamera artik kure uzerinde
        DEGIL, bu yuzden boylam/enlem/olcek yazmak yanlis olurdu; onun yerine
        semanin gercek dugum ve gecis sayisi gosterilir (lib/flow.ts).
      */}
      <p className={styles.hudRight} aria-hidden="true">
        {readout.phase === PHASES.length - 1 ? (
          <>
            <span>
              {FLOW_NODES.length} durum · {FLOW_EDGES.length} geçiş
            </span>
            <span className={styles.hudScale}>kaynak: geçiş tablosu</span>
          </>
        ) : (
          <>
            <span>
              λ {lonLabel} · φ {latLabel}
            </span>
            <span className={styles.hudScale}>ölçek ×{readout.scale.toPrecision(3)}</span>
          </>
        )}
      </p>

      <p className={styles.caption} aria-hidden="true">
        <span className={styles.captionTitle}>{phase.title}</span>
        <span className={styles.captionNote}>{phase.note}</span>
      </p>

      <button type="button" className={styles.skip} onClick={finish}>
        Atla
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ cizim */

interface Camera {
  lon: number;
  lat: number;
  scale: number;
}

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  stars: Star[],
  glyphs: Glyph[],
): Camera {
  const cx = w / 2;
  const cy = h / 2;
  const minDim = Math.min(w, h);

  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, w, h);

  const pSystem = ease(progress(t, AT.SYSTEM, AT.EARTH));
  const pEarth = ease(progress(t, AT.EARTH, AT.TURKEY));
  const pTurkey = ease(progress(t, AT.TURKEY, AT.BAUN));
  const pBaun = ease(progress(t, AT.BAUN, AT.FLOW));
  const pFlow = progress(t, AT.FLOW, 1);

  // --- Katman 1: evren
  const aVoid = window4(t, -0.008, 0.015, 0.155, 0.27);
  drawStars(ctx, w, h, cx, cy, t, stars);
  if (aVoid > 0.01) {
    drawNebula(ctx, w, h, aVoid);
    drawClusters(ctx, w, h, cx, cy, t, aVoid);
    drawGlyphs(ctx, w, h, cx, cy, t, glyphs, aVoid);
  }

  // --- Katman 2: gunes sistemi
  const aSystem = window4(t, 0.092, 0.155, 0.344, 0.445);
  if (aSystem > 0.01) drawSystem(ctx, cx, cy, minDim, pSystem, aSystem, pEarth);

  // --- Katman 3+: dunya / Turkiye / isaret
  const earthR = earthRadius(w, minDim, pSystem, pEarth, pTurkey, pBaun);
  const lon0 = cameraLon(pEarth, pTurkey, pBaun);
  const lat0 = cameraLat(pEarth, pTurkey, pBaun);
  const ec = earthCenter(cx, cy, minDim, pSystem, pEarth);
  drawGlobe(ctx, ec.x, ec.y, earthR, lon0, lat0, t, pTurkey, pBaun, w, h);

  /*
   * --- Katman 6: surec hatti (devre semasi)
   * Onceki katmanlar (yildizlar, kure, isaret) kararir ve yerini devre
   * kartina birakir. Karartma ayri bir dikdortgenle yapilir: her cizim
   * fonksiyonunun kendi alfasini tek tek kismak yerine tek gecis.
   */
  const flowFade = ease(progress(t, AT.BAUN + 0.05, AT.FLOW + 0.03));
  if (flowFade > 0.001) {
    ctx.globalAlpha = flowFade;
    ctx.fillStyle = "#05070a";
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  if (pFlow > 0.0001) drawFlow(ctx, w, h, pFlow);

  // --- Faz gecisi: tarama cizgisi
  drawScanline(ctx, w, h, t);

  // --- Kapanis parlamasi: afise gecis
  const flash = progress(t, 0.94, 1);
  if (flash > 0) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = "#0d1012";
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  return { lon: lon0, lat: lat0, scale: earthR / (minDim * 0.42) };
}

/* --- Evren ------------------------------------------------------------- */

function drawStars(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  t: number,
  stars: Star[],
) {
  // Itme hizi: basta yuksek (evrene dalis), sonra yavaslar ve arka plan olur.
  const speed = mix(0.016, 0.0016, ease(progress(t, 0.0, 0.42)));
  const scale = Math.min(w, h) * 0.62;
  const fade = 1 - ease(progress(t, 0.42, 0.62)) * 0.75;
  // Hizliyken yildizlar nokta degil CIZGI: sinematik hiz hissi.
  const streak = ease(1 - progress(t, 0.02, 0.2));

  for (const s of stars) {
    const zPrev = s.z;
    s.z -= speed;
    if (s.z <= 0.04) s.z += 0.96;
    const k = scale / s.z;
    const x = cx + s.sx * k;
    const y = cy + s.sy * k;
    if (x < -60 || x > w + 60 || y < -60 || y > h + 60) continue;
    const near = 1 - s.z;
    const r = 0.25 + near * near * 1.9;
    const a = (0.18 + near * 0.82) * fade;
    ctx.globalAlpha = a;
    ctx.fillStyle = s.tint > 0.88 ? CYAN : s.tint > 0.74 ? "#cfe7dd" : "#f2f4f3";

    if (streak > 0.02 && s.z < zPrev) {
      const kPrev = scale / Math.min(zPrev + speed * 14 * streak, 1);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = r;
      ctx.beginPath();
      ctx.moveTo(cx + s.sx * kPrev, cy + s.sy * kPrev);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number) {
  const blobs: readonly [number, number, number, string][] = [
    [0.22, 0.3, 0.42, "rgba(15,118,110,0.5)"],
    [0.78, 0.68, 0.5, "rgba(52,227,155,0.22)"],
    [0.55, 0.16, 0.3, "rgba(94,234,212,0.18)"],
  ];
  ctx.globalAlpha = alpha * 0.55;
  for (const [fx, fy, fr, color] of blobs) {
    const x = w * fx;
    const y = h * fy;
    const r = Math.max(w, h) * fr;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(5,7,10,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Takimyildizlar CIZGE olarak cizilir (dugum + kenar + etiket): evren
 * katmaninin bilgisayar muhendisligi karsiligi.
 */
function drawClusters(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  t: number,
  alpha: number,
) {
  const scale = Math.min(w, h) * 0.62;
  const push = 1 - ease(progress(t, 0, 0.34)) * 0.55;
  ctx.font = "700 11px Manrope, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  for (const c of CLUSTERS) {
    const k = (scale / Math.max(c.z * push, 0.08)) * 0.42;
    const pts = c.nodes.map((n) => [cx + n.sx * k, cy + n.sy * k] as const);
    if (pts.every(([x, y]) => x < -80 || x > w + 80 || y < -80 || y > h + 80)) continue;

    ctx.globalAlpha = alpha * 0.4;
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const [a, b] of c.edges) {
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
    }
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.85;
    ctx.fillStyle = ACID;
    for (const [x, y] of pts) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = CYAN;
    ctx.fillText(c.label, pts[0][0] + 9, pts[0][1]);
  }
  ctx.globalAlpha = 1;
}

function drawGlyphs(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  t: number,
  glyphs: Glyph[],
  alpha: number,
) {
  const scale = Math.min(w, h) * 0.62;
  const speed = mix(0.009, 0.001, ease(progress(t, 0, 0.34)));
  ctx.font = "700 12px Manrope, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ACID;

  for (const g of glyphs) {
    g.z -= speed;
    if (g.z <= 0.06) g.z += 0.86;
    const k = scale / g.z;
    const x = cx + g.sx * k;
    const y = cy + g.sy * k;
    if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
    ctx.globalAlpha = alpha * (1 - g.z) * 0.32;
    ctx.fillText(g.ch, x, y);
  }
  ctx.globalAlpha = 1;
}

/* --- Gunes sistemi ----------------------------------------------------- */

function drawSystem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  minDim: number,
  p: number,
  alpha: number,
  pEarth: number,
) {
  const s = mix(0.55, 7.5, p) * minDim;
  // Kamera, 3. yorungedeki Dunya'ya dogru kayar: sistem ters yonde otelenir.
  const ox = -Math.cos(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * p;
  const oy = -Math.sin(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * 0.34 * p;

  ctx.save();
  ctx.translate(cx + ox, cy + oy);
  ctx.globalAlpha = alpha;

  /*
   * Gunes, yorungelerle BIRLIKTE buyutulmez. Once oyle yapildi ve kamera
   * 3. yorungeye yaklastikca gunes de buyuyup tum ekrani kahverengi bir
   * parlamayla dolduruyordu. Yariçap sahne olceginden BAGIMSIZ.
   */
  const sunR = Math.max(minDim * 0.03 * (0.55 + p * 0.5), 2);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sunR * 6);
  g.addColorStop(0, "rgba(255,248,232,0.95)");
  g.addColorStop(0.14, "rgba(255,226,160,0.55)");
  g.addColorStop(0.42, "rgba(255,190,110,0.14)");
  g.addColorStop(1, "rgba(255,170,90,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, sunR * 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff6e2";
  ctx.beginPath();
  ctx.arc(0, 0, sunR, 0, Math.PI * 2);
  ctx.fill();

  /*
   * Yorungeler TEKNIK CIZIM gibi: kesik cizgi, yariçap olcu cizgisi ve dizi
   * indisli etiket. Yorunge = sonsuz dongu, gezegenler = cizelgeleyicinin
   * siradaki isleri.
   */
  ctx.font = "700 11px Manrope, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  for (let i = 0; i < PLANETS.length; i += 1) {
    const pl = PLANETS[i];
    const rx = pl.r * s;
    const ry = rx * 0.34;
    const earth = i === 2;

    ctx.setLineDash(earth ? [] : [6, 7]);
    ctx.lineWidth = earth ? 1.4 : 1;
    ctx.strokeStyle = earth ? "rgba(52,227,155,0.75)" : "rgba(94,234,212,0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const px = Math.cos(pl.angle) * rx;
    const py = Math.sin(pl.angle) * ry;

    if (pl.size > 0) {
      // Izleme kuyrugu
      ctx.strokeStyle = "rgba(94,234,212,0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, pl.angle - 0.45, pl.angle);
      ctx.stroke();

      ctx.fillStyle = pl.color;
      ctx.beginPath();
      ctx.arc(px, py, pl.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Etiket yalnizca yeterince buyukken okunur
    if (rx > minDim * 0.08 && rx < minDim * 2.4) {
      ctx.globalAlpha = alpha * (earth ? 0.95 : 0.4);
      ctx.fillStyle = earth ? ACID : CYAN;
      ctx.fillText(earth ? `orbit[${i}] · dünya` : `orbit[${i}]`, rx + 8, 0);
      ctx.globalAlpha = alpha;
    }
  }

  // Dunya'ya nisan ayraci
  const ex = Math.cos(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s;
  const ey = Math.sin(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * 0.34;
  /*
   * Nisan ayraci ve etiketi, kure buyudukce SILINIR. Once yalnizca katman
   * alfasina bagliydi ve Dunya ekrani doldururken etiket kurenin uzerine
   * biniyordu.
   */
  const aim = alpha * (1 - ease(Math.min(pEarth * 1.6, 1))) * 0.9;
  if (aim > 0.01) {
    const br = Math.max(minDim * 0.05 * (1 - p * 0.4), 10);
    drawBracket(ctx, ex, ey, br, ACID, aim);
    ctx.globalAlpha = aim;
    ctx.fillStyle = ACID;
    ctx.font = "800 11px Manrope, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("HEDEF · DÜNYA", ex + br + 8, ey);
    ctx.globalAlpha = alpha;
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Kose ayraclari: nisan/secim isareti (HUD dili). */
function drawBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
) {
  const arm = r * 0.42;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    ctx.moveTo(x + sx * r, y + sy * r - sy * arm);
    ctx.lineTo(x + sx * r, y + sy * r);
    ctx.lineTo(x + sx * r - sx * arm, y + sy * r);
  }
  ctx.stroke();
}

/* --- Dunya ------------------------------------------------------------- */

function earthCenter(cx: number, cy: number, minDim: number, pSystem: number, pEarth: number) {
  const s = mix(0.55, 7.5, pSystem) * minDim;
  const ox = -Math.cos(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * pSystem;
  const oy = -Math.sin(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * 0.34 * pSystem;
  const ex = cx + ox + Math.cos(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s;
  const ey = cy + oy + Math.sin(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * 0.34;
  return { x: mix(ex, cx, pEarth), y: mix(ey, cy, pEarth) };
}

function earthRadius(
  w: number,
  minDim: number,
  pSystem: number,
  pEarth: number,
  pTurkey: number,
  pBaun: number,
) {
  /*
   * Yorungedeyken de belirgin buyur: once 5.5'te kaliyordu ve sistem geride
   * kalirken Dunya hala nokta kadardi - sahnenin ortasinda bos bir kadraj
   * olusuyordu.
   */
  const inOrbit = mix(0.6, 11, pSystem);
  const globe = minDim * 0.42;
  // Turkiye ekranin ~%72'sini kaplayana kadar buyutulur: x genisligi ~0.247
  // birim kure yariçapi (26.2D-44.8D, ~39K enleminde).
  const turkeyFit = (w * 0.72) / 0.247;
  const r = mix(mix(inOrbit, globe, pEarth), turkeyFit, pTurkey);
  /*
   * Son yakinlasma olculu: once 2.6 katti ve kamera Balikesir'i de gecip
   * kadraji bosaltiyordu. 1.45 kat, isaret ve Turkiye'nin bati yarisi
   * kadrajda kalacak kadar yaklasir.
   */
  return mix(r, turkeyFit * 1.45, pBaun);
}

function cameraLon(pEarth: number, pTurkey: number, pBaun: number) {
  return mix(mix(mix(-42, 34, pEarth), 35.2, pTurkey), BALIKESIR[0], pBaun);
}

function cameraLat(pEarth: number, pTurkey: number, pBaun: number) {
  return mix(mix(mix(12, 38, pEarth), 39.2, pTurkey), BALIKESIR[1], pBaun);
}

function drawGlobe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  lon0: number,
  lat0: number,
  t: number,
  pTurkey: number,
  pBaun: number,
  w: number,
  h: number,
) {
  if (R < 0.4) return;
  const far = R < Math.min(w, h) * 1.6;

  ctx.save();
  // Kure disi hicbir sey cizilmez (yakin planda bu sinir ekranin disindadir).
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // Okyanus
  const oc = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
  oc.addColorStop(0, "#15514c");
  oc.addColorStop(0.55, "#0f3b3c");
  oc.addColorStop(1, "#08211f");
  ctx.fillStyle = oc;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

  /*
   * Kara parcalari. Yakin planda (pTurkey buyurken) SOLDURULUR: bu konturlar
   * kaba ve dekoratif (src/lib/geo.ts), o olcekte gercek kiyi cizgisi gibi
   * okunmalari yaniltici olurdu.
   */
  const landAlpha = 1 - pTurkey * 0.88;
  if (landAlpha > 0.02) {
    ctx.globalAlpha = landAlpha;
    ctx.fillStyle = "#2f4338";
    for (const ring of LANDMASSES) {
      tracePath(ctx, ring, cx, cy, R, lon0, lat0);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Tel kafes: paralel / meridyen (teknik cizim katmani)
  const gridAlpha = window4(t, 0.304, 0.367, 0.524, 0.619);
  if (gridAlpha > 0.01) drawGraticule(ctx, cx, cy, R, lon0, lat0, gridAlpha);

  // Dugum agi + paketler (CS motifi)
  const netAlpha = window4(t, 0.336, 0.398, 0.5, 0.571);
  if (netAlpha > 0.01) drawNetwork(ctx, cx, cy, R, lon0, lat0, t, netAlpha);

  // Turkiye: 4. fazdan itibaren kendini CIZER
  if (pTurkey > 0.001) drawTurkey(ctx, cx, cy, R, lon0, lat0, pTurkey);

  if (far) {
    // Kure golgesi: sag alt karanlik
    const sh = ctx.createRadialGradient(
      cx - R * 0.38, cy - R * 0.42, R * 0.15,
      cx, cy, R * 1.08,
    );
    sh.addColorStop(0, "rgba(0,0,0,0)");
    sh.addColorStop(0.62, "rgba(2,6,8,0.28)");
    sh.addColorStop(1, "rgba(2,6,8,0.88)");
    ctx.fillStyle = sh;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  }

  ctx.restore();

  if (far) {
    // Atmosfer halkasi
    ctx.strokeStyle = "rgba(94,234,212,0.55)";
    ctx.lineWidth = Math.max(1, R * 0.012);
    ctx.shadowColor = "rgba(94,234,212,0.65)";
    ctx.shadowBlur = R * 0.22;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  if (pBaun > 0.001) drawMarker(ctx, cx, cy, R, lon0, lat0, pBaun, w, h);
}

function drawGraticule(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  lon0: number,
  lat0: number,
  alpha: number,
) {
  ctx.globalAlpha = alpha * 0.3;
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let lon = -180; lon < 180; lon += 30) {
    let started = false;
    for (let lat = -80; lat <= 80; lat += 4) {
      const p = project(lon, lat, lon0, lat0);
      if (!p.visible) {
        started = false;
        continue;
      }
      const x = cx + p.x * R;
      const y = cy - p.y * R;
      if (started) ctx.lineTo(x, y);
      else {
        ctx.moveTo(x, y);
        started = true;
      }
    }
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    let started = false;
    for (let lon = -180; lon <= 180; lon += 4) {
      const p = project(lon, lat, lon0, lat0);
      if (!p.visible) {
        started = false;
        continue;
      }
      const x = cx + p.x * R;
      const y = cy - p.y * R;
      if (started) ctx.lineTo(x, y);
      else {
        ctx.moveTo(x, y);
        started = true;
      }
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/**
 * Dugum agi: yaylar buyuk daire uzerinde ornenir ve uzerlerinde birer "paket"
 * yurur. Dekoratif - gercek bir altyapi, sunucu ya da trafik gostermez.
 */
function drawNetwork(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  lon0: number,
  lat0: number,
  t: number,
  alpha: number,
) {
  const SAMPLES = 22;
  ctx.lineWidth = 1.2;

  NET_NODES.forEach((node, i) => {
    const pts: { x: number; y: number }[] = [];
    for (let k = 0; k <= SAMPLES; k += 1) {
      const [lon, lat] = slerpLonLat(node, HUB, k / SAMPLES);
      const p = project(lon, lat, lon0, lat0);
      if (!p.visible) continue;
      pts.push({ x: cx + p.x * R, y: cy - p.y * R });
    }
    if (pts.length < 2) return;

    ctx.globalAlpha = alpha * 0.4;
    ctx.strokeStyle = CYAN;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k < pts.length; k += 1) ctx.lineTo(pts[k].x, pts[k].y);
    ctx.stroke();

    // Paket: yay uzerinde ilerleyen tek nokta
    const u = (t * 2.8 + i * 0.17) % 1;
    const pk = pts[Math.min(Math.floor(u * pts.length), pts.length - 1)];
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ACID;
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, clamp(R * 0.009, 1.6, 5), 0, Math.PI * 2);
    ctx.fill();

    // Dugum
    const np = project(node[0], node[1], lon0, lat0);
    if (np.visible) {
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = ACID;
      ctx.beginPath();
      ctx.arc(cx + np.x * R, cy - np.y * R, clamp(R * 0.012, 2, 7), 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
}

/**
 * Turkiye konturu CIZER GIBI belirir (plotter/CAD izi), kose noktalari
 * isaretlenir ve cevresine olcu cercevesi konur. Cerceve etiketi konturun
 * GERCEK kose sayisini ve kaba/dekoratif oldugunu yazar.
 */
function drawTurkey(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  lon0: number,
  lat0: number,
  p: number,
) {
  const pts = TURKEY.map(([lon, lat]) => {
    const pr = project(lon, lat, lon0, lat0);
    return { x: cx + pr.x * R, y: cy - pr.y * R, visible: pr.visible };
  }).filter((q) => q.visible);
  if (pts.length < 3) return;

  const draw01 = ease(Math.min(p / 0.55, 1));
  const shown = Math.max(Math.floor(draw01 * (pts.length - 1)), 1);

  // Dolgu yalnizca kontur tamamlandiginda
  const fillA = ease(progress(p, 0.5, 0.78));
  if (fillA > 0.01) {
    ctx.globalAlpha = fillA;
    ctx.fillStyle = `rgba(52,227,155,${(0.14 + p * 0.1).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Kendini cizen kontur
  ctx.strokeStyle = ACID;
  ctx.lineWidth = Math.max(1.5, Math.min(R * 0.0016, 4));
  ctx.shadowColor = "rgba(52,227,155,0.85)";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i <= shown; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Kose isaretleri (cokgenin dugumleri)
  const sq = Math.max(Math.min(R * 0.004, 5), 2);
  ctx.strokeStyle = ACID;
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.8;
  for (let i = 0; i <= shown; i += 1) {
    ctx.strokeRect(pts[i].x - sq / 2, pts[i].y - sq / 2, sq, sq);
  }
  ctx.globalAlpha = 1;

  // Olcu cercevesi + etiket
  const boxA = ease(progress(p, 0.55, 0.85));
  if (boxA > 0.01) {
    const xs = pts.map((q) => q.x);
    const ys = pts.map((q) => q.y);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    const pad = Math.max(R * 0.01, 10);
    ctx.globalAlpha = boxA * 0.55;
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1;
    ctx.setLineDash([7, 6]);
    ctx.strokeRect(x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2);
    ctx.setLineDash([]);
    ctx.globalAlpha = boxA * 0.9;
    ctx.fillStyle = CYAN;
    ctx.font = "700 11px Manrope, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(`${TURKEY.length - 1} köşe · kaba kontur, dekoratif`, x0 - pad, y0 - pad - 6);
    ctx.globalAlpha = 1;
  }
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  lon0: number,
  lat0: number,
  p: number,
  w: number,
  h: number,
) {
  const pr = project(BALIKESIR[0], BALIKESIR[1], lon0, lat0);
  if (!pr.visible) return;
  const x = cx + pr.x * R;
  const y = cy - pr.y * R;
  const base = Math.min(w, h) * 0.04;

  // Artı nisangah: tam ekran ince cizgiler (HUD dili)
  ctx.globalAlpha = p * 0.32;
  ctx.strokeStyle = ACID;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(w, y);
  ctx.moveTo(x, 0);
  ctx.lineTo(x, h);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.globalAlpha = 1;
  ctx.strokeStyle = ACID;
  ctx.fillStyle = ACID;
  ctx.lineWidth = 2;
  ctx.shadowColor = "rgba(52,227,155,0.9)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(x, y, base * 0.16, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 2; i += 1) {
    const k = (p + i * 0.5) % 1;
    ctx.globalAlpha = (1 - k) * 0.8;
    ctx.beginPath();
    ctx.arc(x, y, base * (0.28 + k * 1.5), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  drawBracket(ctx, x, y, base, ACID, 0.9);

  ctx.font = "800 12px Manrope, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ACID;
  ctx.fillText("BALIKESİR · BAÜN", x + base + 10, y - 8);
  ctx.font = "600 11px Manrope, system-ui, sans-serif";
  ctx.fillStyle = CYAN;
  ctx.fillText(
    `${BALIKESIR[0].toFixed(2)}° D · ${BALIKESIR[1].toFixed(2)}° K`,
    x + base + 10,
    y + 8,
  );
}

/** Faz sinirinda asagi suzulen ince tarama cizgisi. */
function drawScanline(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  for (const ph of PHASES) {
    const k = progress(t, ph.at, ph.at + 0.07);
    if (k <= 0 || k >= 1) continue;
    const y = ease(k) * h;
    const a = Math.sin(k * Math.PI) * 0.5;
    const g = ctx.createLinearGradient(0, y - 90, 0, y + 6);
    g.addColorStop(0, "rgba(52,227,155,0)");
    g.addColorStop(1, `rgba(52,227,155,${(a * 0.16).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 90, w, 96);
    ctx.globalAlpha = a;
    ctx.fillStyle = ACID;
    ctx.fillRect(0, y, w, 1);
    ctx.globalAlpha = 1;
  }
}

/** Halkayi ekran koordinatlarinda bir path'e cevirir (gorunmeyen noktalar atlanir). */
function tracePath(
  ctx: CanvasRenderingContext2D,
  ring: readonly (readonly [number, number])[],
  cx: number,
  cy: number,
  R: number,
  lon0: number,
  lat0: number,
) {
  ctx.beginPath();
  let started = false;
  for (const [lon, lat] of ring) {
    const p = project(lon, lat, lon0, lat0);
    if (!p.visible) {
      started = false;
      continue;
    }
    const x = cx + p.x * R;
    const y = cy - p.y * R;
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
}

/* ------------------------------------------------- surec hatti (katman 6) */

type Pt = { x: number; y: number };

/** Polycizginin toplam uzunlugu. */
function polyLength(pts: Pt[]): number {
  let L = 0;
  for (let i = 1; i < pts.length; i += 1) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return L;
}

/** Polycizgi uzerinde `f` oranindaki nokta (0..1). */
function polyAt(pts: Pt[], f: number): Pt {
  const total = polyLength(pts);
  let want = clamp(f, 0, 1) * total;
  for (let i = 1; i < pts.length; i += 1) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (want <= seg || i === pts.length - 1) {
      const k = seg === 0 ? 0 : want / seg;
      return {
        x: mix(pts[i - 1].x, pts[i].x, clamp(k, 0, 1)),
        y: mix(pts[i - 1].y, pts[i].y, clamp(k, 0, 1)),
      };
    }
    want -= seg;
  }
  return pts[pts.length - 1];
}

/** Polycizgiyi `f` oranina kadar cizer: hatlar kendini cizmis gibi uzar. */
function strokePoly(ctx: CanvasRenderingContext2D, pts: Pt[], f: number) {
  if (f <= 0) return;
  const total = polyLength(pts);
  let left = clamp(f, 0, 1) * total;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length && left > 0; i += 1) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (left >= seg) {
      ctx.lineTo(pts[i].x, pts[i].y);
      left -= seg;
    } else {
      const k = seg === 0 ? 0 : left / seg;
      ctx.lineTo(mix(pts[i - 1].x, pts[i].x, k), mix(pts[i - 1].y, pts[i].y, k));
      left = 0;
    }
  }
  ctx.stroke();
}

/** Baski devre usulu dik acili yol: once yatay, sonra dikey, sonra yatay. */
function route(a: Pt, b: Pt): Pt[] {
  if (Math.abs(a.y - b.y) < 0.5) return [a, b];
  const midX = (a.x + b.x) / 2;
  return [a, { x: midX, y: a.y }, { x: midX, y: b.y }, b];
}

/**
 * Surec hatti: basvurunun KODDAKI gecis tablosu bir devre karti gibi cizilir,
 * sinyal dugumden dugume akar.
 *
 * Veri `lib/flow.ts`ten gelir ve orasi backend'deki `transitions.py`nin
 * aynisidir. Makine denetimi bir gecis DEGILDIR: kesik cizgiyle, ayri renkte
 * ve "kanit - karar degil" notuyla cizilir. Tabloda karsiligi olmayan
 * durumlar bagli olmayan pad olarak gosterilir.
 */
function drawFlow(ctx: CanvasRenderingContext2D, w: number, h: number, p: number) {
  /*
   * DUZEN. Yatay ekranda hat soldan saga akar. PORTRE ekranda (telefon) ayni
   * hat 390 piksele SIGMIYOR: dugum etiketleri ust uste biniyordu. O yuzden
   * portrede sema DIK cevrilir - normalize koordinatlarin x/y'si takas edilir,
   * hat yukaridan asagi akar, sonuclar alta yelpazelenir.
   */
  const portrait = h > w * 1.15;
  const bx = w * (portrait ? 0.1 : 0.05);
  const bw = w * (portrait ? 0.76 : 0.78);
  const by = h * (portrait ? 0.14 : 0.2);
  const bh = h * (portrait ? 0.62 : 0.52);
  const minDim = Math.min(w, h);
  const fs = clamp(minDim * 0.019, 8, 14);
  const tight = w < 760;

  const at = (n: { x: number; y: number }): Pt =>
    portrait
      ? { x: bx + n.y * bw, y: by + n.x * bh }
      : { x: bx + n.x * bw, y: by + n.y * bh };

  // --- Katman 1: zemin (kart izgarasi + cerceve)
  const l0 = layer(p, 0);
  if (l0 > 0.01) {
    ctx.save();
    ctx.globalAlpha = l0 * 0.5;
    ctx.strokeStyle = "rgba(52,227,155,0.10)";
    ctx.lineWidth = 1;
    const step = Math.max(26, minDim * 0.05);
    ctx.beginPath();
    for (let x = bx; x <= bx + bw; x += step) {
      ctx.moveTo(Math.round(x) + 0.5, by);
      ctx.lineTo(Math.round(x) + 0.5, by + bh);
    }
    for (let y = by; y <= by + bh; y += step) {
      ctx.moveTo(bx, Math.round(y) + 0.5);
      ctx.lineTo(bx + bw, Math.round(y) + 0.5);
    }
    ctx.stroke();
    ctx.restore();

    // Kartin dort kosesinde ayrac (HUD diliyle ayni).
    const arm = Math.max(14, minDim * 0.03);
    ctx.save();
    ctx.globalAlpha = l0 * 0.55;
    ctx.strokeStyle = ACID;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const [sx, sy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      const x = bx + sx * bw;
      const y = by + sy * bh;
      const dx = sx === 0 ? arm : -arm;
      const dy = sy === 0 ? arm : -arm;
      ctx.moveTo(x + dx, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // --- Katman 2: hatlar
  const l1 = layer(p, 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const chain: Pt[] = [];
  for (const e of FLOW_EDGES) {
    const a = at(flowNode(e.from));
    const b = at(flowNode(e.to));
    const pts = route(a, b);
    const karar = e.from === "REVIEW_PENDING";
    ctx.strokeStyle = karar ? "rgba(94,234,212,0.62)" : "rgba(52,227,155,0.78)";
    ctx.lineWidth = karar ? 1.4 : 2;
    ctx.globalAlpha = l1;
    strokePoly(ctx, pts, l1);
    if (!karar) {
      if (chain.length === 0) chain.push(a);
      chain.push(b);
    }
  }
  ctx.globalAlpha = 1;

  /*
   * Makine denetimi yan hatti: KESIK cizgi ve farkli renk. Gecis tablosunda
   * yoktur; ciktisi komisyona yalnizca KANIT olarak gider.
   */
  /*
   * Yol NORMALIZE uzayda kurulup at() ile eslenir: boylece portrede de
   * (x/y takasli) dogru yerden gecer, pikselle ugrasmaya gerek kalmaz.
   */
  const nFrom = flowNode(AUDIT_BRANCH.from);
  const nTo = flowNode(AUDIT_BRANCH.to);
  const auditFrom = at(nFrom);
  const auditTo = at(nTo);
  const auditPath: Pt[] = [
    auditFrom,
    at({ x: nFrom.x, y: AUDIT_BRANCH.y }),
    at({ x: nTo.x, y: AUDIT_BRANCH.y }),
    auditTo,
  ];
  /*
   * Kutu, yan hattin ORTASINA konur - dalin ciktigi dugumun tam karsisina
   * degil. Karsisina konunca portrede kutunun etiketi o dugumun etiketiyle
   * ust uste biniyordu. Hat yine VALIDATING'den cikip REVIEW_PENDING'e gider;
   * degisen yalnizca kutunun hat uzerindeki yeri.
   */
  const auditBox = at({ x: (nFrom.x + nTo.x) / 2, y: AUDIT_BRANCH.y });
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = "rgba(157,100,7,0.85)";
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = l1;
  strokePoly(ctx, auditPath, l1);
  ctx.restore();

  // --- Katman 2b: sinyal. Ana zincir boyunca akar, sonra onay koluna gecer.
  if (l1 > 0.4) {
    const tail = route(at(flowNode("REVIEW_PENDING")), at(flowNode("APPROVED")));
    const full = [...chain, ...tail.slice(1)];
    const u = clamp(progress(p, 0.4, 0.97), 0, 1);
    const head = polyAt(full, u);
    const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, fs * 1.8);
    glow.addColorStop(0, "rgba(52,227,155,0.85)");
    glow.addColorStop(1, "rgba(52,227,155,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(head.x, head.y, fs * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#eafff6";
    ctx.beginPath();
    ctx.arc(head.x, head.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Katman 3: dugumler ve metin
  const l2 = layer(p, 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const n of FLOW_NODES) {
    const q = at(n);
    const r = Math.max(5, minDim * 0.011);
    const sonuc = n.id === "APPROVED" || n.id === "REJECTED" || n.id === "REVISION_REQUIRED";
    const renk = n.id === "APPROVED" ? ACID : n.id === "REJECTED" ? "#f08a8a" : CYAN;

    ctx.globalAlpha = l1;
    ctx.fillStyle = "#05070a";
    ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
    ctx.strokeStyle = renk;
    ctx.lineWidth = sonuc ? 2 : 1.4;
    ctx.strokeRect(q.x - r, q.y - r, r * 2, r * 2);
    if (n.id === "REVIEW_PENDING") {
      // Karar dugumu: ici dolu, cunku akisin agirlik merkezi burasi.
      ctx.fillStyle = "rgba(94,234,212,0.22)";
      ctx.fillRect(q.x - r + 2, q.y - r + 2, r * 2 - 4, r * 2 - 4);
    }

    ctx.globalAlpha = l2;
    ctx.font = `600 ${fs}px "Space Grotesk", system-ui, sans-serif`;
    ctx.fillStyle = renk;
    /*
     * Etiket, dugumlerin hangi yonde dizildigine gore konur: dizilim dikey
     * ise yana, yatay ise alta. Aksi halde komsu etiketler ust uste biner.
     */
    const yanaYaz = portrait ? !sonuc : sonuc;
    if (yanaYaz) {
      ctx.textAlign = "left";
      ctx.fillText(n.label, q.x + r + 6, q.y);
      ctx.textAlign = "center";
    } else {
      ctx.fillText(n.label, q.x, q.y + r + fs * 1.15);
    }
  }

  // Komut etiketleri (SUBMIT, START_VALIDATION, ...) - dar ekranda gizlenir.
  if (!tight) {
    ctx.globalAlpha = l2 * 0.75;
    ctx.font = `600 ${fs * 0.78}px "Space Grotesk", system-ui, sans-serif`;
    ctx.fillStyle = "rgba(178,188,189,0.9)";
    for (const e of FLOW_EDGES) {
      if (e.from === "REVIEW_PENDING") continue;
      const a = at(flowNode(e.from));
      const b = at(flowNode(e.to));
      ctx.fillText(e.command, (a.x + b.x) / 2, a.y - Math.max(10, minDim * 0.024));
    }
  }

  // Makine denetimi kutusu + "karar degil" notu
  ctx.globalAlpha = l2;
  /*
   * Etiketlerin arkasina zemin: kesik dikey hat tam buradan geciyor ve yazinin
   * ustunden gecip okunakliligi bozuyordu.
   */
  const plaque = (text: string, y: number, size: number, weight: number) => {
    ctx.font = `${weight} ${size}px "Space Grotesk", system-ui, sans-serif`;
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = "#05070a";
    ctx.fillRect(auditBox.x - tw / 2 - 5, y - size * 0.72, tw + 10, size * 1.44);
    ctx.fillStyle = "rgba(240,190,110,0.95)";
    ctx.fillText(text, auditBox.x, y);
  };
  plaque(AUDIT_BRANCH.label, auditBox.y - fs * 1.35, fs * 0.88, 700);
  plaque(AUDIT_BRANCH.note, auditBox.y + fs * 1.6, fs * 0.78, 600);
  ctx.globalAlpha = l1;
  ctx.strokeStyle = "rgba(157,100,7,0.85)";
  ctx.lineWidth = 1.4;
  const abw = Math.max(9, minDim * 0.016);
  ctx.strokeRect(auditBox.x - abw, auditBox.y - abw * 0.6, abw * 2, abw * 1.2);

  /*
   * Tabloda karsiligi olmayan durumlar: BAGLI OLMAYAN pad olarak, altlarinda
   * acik notuyla. Tanimli olmalari uygulanmis olduklari anlamina gelmez.
   */
  if (!tight) {
    const uy = by + bh * 1.12;
    /*
     * Alfa bilerek yuksek: bu DEKORATIF degil, anlam tasiyan bir not
     * ("tanimli ama bagli degil"). Olculen kontrast 0.45 birlesik alfada
     * 2.80'e dusuyordu - AA esigi 4.5'in altinda. 0.85'te 7.64.
     */
    ctx.globalAlpha = l2;
    ctx.font = `600 ${fs * 0.72}px "Space Grotesk", system-ui, sans-serif`;
    ctx.fillStyle = "rgba(178,188,189,0.85)";
    ctx.textAlign = "left";
    ctx.fillText("tanımlı · bu dilimde bağlı değil", bx, uy + fs * 1.6);
    ctx.strokeStyle = "rgba(178,188,189,0.45)";
    ctx.lineWidth = 1;
    let px = bx;
    for (const u of UNWIRED) {
      const pw = ctx.measureText(u).width;
      ctx.strokeRect(px, uy - 4, 4, 4);
      ctx.fillText(u, px + 9, uy - 2);
      px += pw + 22;
    }
    ctx.textAlign = "center";
  }

  ctx.globalAlpha = 1;
}
