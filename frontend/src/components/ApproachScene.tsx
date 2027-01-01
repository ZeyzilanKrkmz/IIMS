import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./ApproachScene.module.css";
import { BALIKESIR, LANDMASSES, TURKEY, ease, mix, progress, project } from "@/lib/geo";

/**
 * Acilis sahnesi: evren -> gunes sistemi -> dunya -> Turkiye -> BAUN.
 *
 * NE DEGILDIR: gercek bir harita, uydu goruntusu ya da konum servisi degildir.
 * Tamamen dekoratif, projenin kendi kaba vektorel konturlarindan (src/lib/geo.ts)
 * canvas uzerine cizilen bir gecistir. Hicbir is kurali, olcum veya karar bu
 * sahneden turetilmez; sahne atlanirsa HICBIR bilgi kaybolmaz.
 *
 * ERISILEBILIRLIK:
 * - `prefers-reduced-motion: reduce` secili kullanicida sahne HIC calismaz
 *   (bilesen cagiran tarafta hic takilmaz, bkz. Landing).
 * - Canvas ve yazilar `aria-hidden`: altta duran afis ekran okuyucuya zaten
 *   acik, sahne onu tekrar etmez.
 * - Her an gorunur ve odaklanabilir bir "Geç" dugmesi vardir; Esc de atlar.
 */

/** Sahnenin toplam suresi (ms). Atlanabilir oldugu icin kisa tutulur. */
const DURATION = 6800;

/** Faz sinirlari (normalize zaman). */
const P = {
  universe: [0.0, 0.17],
  system: [0.17, 0.4],
  earth: [0.4, 0.63],
  turkey: [0.63, 0.87],
  baun: [0.87, 1.0],
} as const;

const CAPTIONS: readonly { at: number; title: string; note: string }[] = [
  { at: 0.0, title: "Evren", note: "bir yer arıyoruz" },
  { at: 0.17, title: "Güneş sistemi", note: "üçüncü yörünge" },
  { at: 0.4, title: "Dünya", note: "yaklaşılıyor" },
  { at: 0.63, title: "Türkiye", note: "Anadolu" },
  { at: 0.87, title: "Balıkesir", note: "BAÜN" },
];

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

function makeStars(count: number): Star[] {
  const rnd = seeded(20261230);
  const out: Star[] = [];
  for (let i = 0; i < count; i += 1) {
    // Merkeze cok yakin dogan yildizlar itmede cirkin sicriyor: halka icinde dogar.
    const a = rnd() * Math.PI * 2;
    const r = 0.18 + rnd() * 1.25;
    out.push({ sx: Math.cos(a) * r, sy: Math.sin(a) * r, z: 0.08 + rnd() * 0.92, tint: rnd() });
  }
  return out;
}

const STARS = makeStars(520);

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

export interface ApproachSceneProps {
  /** Sahne bittiginde ya da atlandiginda cagirilir. */
  onDone: () => void;
}

export function ApproachScene({ onDone }: ApproachSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const [caption, setCaption] = useState(0);
  const [closing, setClosing] = useState(false);

  /** Tek cikis yolu: iki kez cagrilmaz (hem Esc hem dugme basilirsa). */
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setClosing(true);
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
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let start = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const stars = STARS.map((s) => ({ ...s }));

    const frame = (now: number) => {
      if (!start) start = now;
      const t = Math.min((now - start) / DURATION, 1);
      draw(ctx, w, h, t, stars);

      let idx = 0;
      for (let i = 0; i < CAPTIONS.length; i += 1) {
        if (t >= CAPTIONS[i].at) idx = i;
      }
      setCaption((prev) => (prev === idx ? prev : idx));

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
  }, [finish]);

  const c = CAPTIONS[caption];

  return (
    <div className={`${styles.scene} ${closing ? styles.closing : ""}`}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

      <p className={styles.caption} aria-hidden="true">
        <span className={styles.captionTitle}>{c.title}</span>
        <span className={styles.captionNote}>{c.note}</span>
      </p>

      <button type="button" className={styles.skip} onClick={finish}>
        Geç
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ cizim */

function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  stars: Star[],
) {
  const cx = w / 2;
  const cy = h / 2;
  const minDim = Math.min(w, h);

  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, w, h);

  drawStars(ctx, w, h, cx, cy, t, stars);

  const pSystem = ease(progress(t, P.system[0], P.system[1]));
  const pEarth = ease(progress(t, P.earth[0], P.earth[1]));
  const pTurkey = ease(progress(t, P.turkey[0], P.turkey[1]));
  const pBaun = ease(progress(t, P.baun[0], P.baun[1]));

  // --- Gunes sistemi: 2. fazda belirir, 3. fazda geride kalir
  const systemAlpha = Math.min(progress(t, 0.14, 0.22), 1) * (1 - pEarth);
  if (systemAlpha > 0.01) {
    drawSystem(ctx, cx, cy, minDim, pSystem, systemAlpha);
  }

  // --- Dunya: 2. fazda yorungede bir nokta, sonra ekrani doldurur
  const earthR = earthRadius(w, minDim, pSystem, pEarth, pTurkey, pBaun);
  const lon0 = cameraLon(pEarth, pTurkey, pBaun);
  const lat0 = cameraLat(pEarth, pTurkey, pBaun);
  const ec = earthCenter(cx, cy, minDim, pSystem, pEarth);

  drawGlobe(ctx, ec.x, ec.y, earthR, lon0, lat0, pTurkey, pBaun, w, h);

  // --- Kapanis parlamasi: afise gecis
  const flash = progress(t, 0.94, 1);
  if (flash > 0) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = "#0d1012";
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
}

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

  for (const s of stars) {
    s.z -= speed;
    if (s.z <= 0.04) s.z += 0.96;
    const k = scale / s.z;
    const x = cx + s.sx * k;
    const y = cy + s.sy * k;
    if (x < -40 || x > w + 40 || y < -40 || y > h + 40) continue;
    const near = 1 - s.z;
    const r = 0.25 + near * near * 1.9;
    const a = (0.18 + near * 0.82) * fade;
    ctx.globalAlpha = a;
    ctx.fillStyle = s.tint > 0.88 ? "#5eead4" : s.tint > 0.74 ? "#cfe7dd" : "#f2f4f3";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSystem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  minDim: number,
  p: number,
  alpha: number,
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
   * parlamayla dolduruyordu; yildizlar ve Dunya icinde kayboluyordu. Gercek
   * yaklasmada da gunes geride kalir: yariçap sahne olceginden BAGIMSIZ.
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

  // Yorungeler + gezegenler
  ctx.lineWidth = 1;
  for (const pl of PLANETS) {
    const rx = pl.r * s;
    const ry = rx * 0.34;
    ctx.strokeStyle = "rgba(94,234,212,0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (pl.size > 0) {
      ctx.fillStyle = pl.color;
      ctx.beginPath();
      ctx.arc(Math.cos(pl.angle) * rx, Math.sin(pl.angle) * ry, pl.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Dunya'nin ekrandaki merkezi: yorungedeki noktadan ekran merkezine kayar. */
function earthCenter(cx: number, cy: number, minDim: number, pSystem: number, pEarth: number) {
  const s = mix(0.55, 7.5, pSystem) * minDim;
  const ox = -Math.cos(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * pSystem;
  const oy = -Math.sin(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * 0.34 * pSystem;
  const ex = cx + ox + Math.cos(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s;
  const ey = cy + oy + Math.sin(EARTH_ORBIT.angle) * EARTH_ORBIT.r * s * 0.34;
  // 3. fazda tam merkeze oturur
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
  const inOrbit = mix(0.6, 5.5, pSystem);
  const globe = minDim * 0.42;
  // Turkiye ekranin ~%72'sini kaplayana kadar buyutulur: x genisligi ~0.247
  // birim kure yariçapi (26.2E-44.8E, ~39K enleminde).
  const turkeyFit = (w * 0.72) / 0.247;
  const r = mix(mix(inOrbit, globe, pEarth), turkeyFit, pTurkey);
  /*
   * Son yakinlasma olculu: once 2.6 katti ve kamera Balikesir'i de gecip
   * kadraji bosaltiyordu - sahnenin son yarim saniyesi bos bir yesil alana
   * bakiyordu. 1.45 kat, isaret ve Turkiye'nin bati yarisi kadrajda kalacak
   * kadar yaklasir.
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
   * okunmalari yaniltici olurdu. Turkiye yakin planinda ekranda yalnizca
   * denizin rengi ve vurgulanan Turkiye silueti kalir.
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

  // Turkiye: 4. fazdan itibaren vurgulanir
  if (pTurkey > 0.001) {
    ctx.globalAlpha = Math.min(pTurkey * 1.6, 1);
    ctx.fillStyle = `rgba(52,227,155,${(0.14 + pTurkey * 0.1).toFixed(3)})`;
    tracePath(ctx, TURKEY, cx, cy, R, lon0, lat0);
    ctx.fill();
    ctx.strokeStyle = "#34e39b";
    ctx.lineWidth = Math.max(1.5, Math.min(R * 0.0016, 4));
    ctx.shadowColor = "rgba(52,227,155,0.85)";
    ctx.shadowBlur = 18;
    tracePath(ctx, TURKEY, cx, cy, R, lon0, lat0);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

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

  // Balikesir isareti
  if (pBaun > 0.001) {
    const p = project(BALIKESIR[0], BALIKESIR[1], lon0, lat0);
    if (p.visible) {
      const x = cx + p.x * R;
      const y = cy - p.y * R;
      const base = Math.min(w, h) * 0.035;
      ctx.strokeStyle = "#34e39b";
      ctx.fillStyle = "#34e39b";
      ctx.lineWidth = 2;
      ctx.shadowColor = "rgba(52,227,155,0.9)";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(x, y, base * 0.18, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 2; i += 1) {
        const k = (pBaun + i * 0.5) % 1;
        ctx.globalAlpha = (1 - k) * 0.8;
        ctx.beginPath();
        ctx.arc(x, y, base * (0.3 + k * 1.5), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }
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
