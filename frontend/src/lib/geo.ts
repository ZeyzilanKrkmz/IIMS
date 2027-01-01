/*
 * Karsilama sahnesi icin KABA vektorel cografya.
 *
 * NEDEN BURADA: AGENTS.md veri siniri geregi repoda gercek fotograf, uydu
 * goruntusu veya disaridan cekilen varlik tutulmaz. Acilis sahnesindeki dunya
 * ve Turkiye bu yuzden projenin kendi elle yazilmis, kaba vektorel
 * konturlarindan cizilir.
 *
 * DURUSTLUK: bu konturlar DEKORATIFTIR. Kartografik dogruluk iddiasi tasimaz,
 * resmi sinir belgesi degildir ve hicbir is kurali, karar ya da olcum bu
 * verilerden turetilmez. Yalnizca acilis animasyonunu cizmek icindir.
 *
 * Birim: [boylam, enlem] derece (WGS84 yaklasigi), halka kapali.
 */

/** Tek bir kara parcasinin kapali konturu: [lon, lat] noktalari. */
export type Ring = readonly (readonly [number, number])[];

/** Kaba kita konturlari - dunya kuresini cizmek icin yeterli ayrinti. */
export const LANDMASSES: readonly Ring[] = [
  // Avrasya
  [
    [-9, 37], [-9, 43], [-2, 43], [0, 49], [4, 52], [8, 54], [10, 57], [5, 60],
    [10, 64], [16, 69], [28, 71], [40, 68], [55, 70], [70, 73], [85, 74],
    [100, 76], [115, 73], [130, 71], [145, 70], [160, 69], [170, 66], [179, 65],
    [170, 60], [162, 58], [155, 52], [143, 46], [135, 43], [130, 38], [125, 38],
    [122, 31], [118, 24], [110, 21], [105, 10], [100, 6], [98, 8], [95, 16],
    [90, 22], [80, 8], [77, 8], [72, 20], [68, 24], [62, 25], [57, 22],
    [48, 12], [44, 13], [43, 30], [35, 31], [36, 36], [30, 40], [26, 40],
    [23, 38], [20, 39], [18, 42], [13, 45], [8, 44], [3, 43], [-3, 36],
    [-6, 36], [-9, 37],
  ],
  // Afrika
  [
    [-17, 15], [-16, 22], [-10, 30], [0, 36], [10, 37], [20, 32], [25, 31],
    [32, 31], [35, 24], [38, 18], [43, 12], [51, 12], [48, 5], [41, -1],
    [40, -10], [35, -18], [33, -26], [27, -33], [20, -34], [18, -29],
    [14, -22], [12, -16], [9, -1], [9, 4], [3, 6], [-5, 5], [-8, 5],
    [-13, 9], [-17, 15],
  ],
  // Kuzey Amerika
  [
    [-168, 66], [-160, 71], [-140, 70], [-125, 70], [-110, 68], [-95, 68],
    [-80, 70], [-70, 67], [-60, 58], [-65, 50], [-60, 46], [-66, 44],
    [-70, 42], [-75, 37], [-81, 31], [-80, 25], [-84, 30], [-90, 29],
    [-97, 26], [-97, 20], [-90, 15], [-84, 10], [-78, 8], [-83, 14],
    [-88, 18], [-95, 18], [-105, 22], [-110, 24], [-117, 32], [-124, 40],
    [-125, 48], [-132, 55], [-140, 60], [-150, 60], [-160, 58], [-165, 60],
    [-168, 66],
  ],
  // Guney Amerika
  [
    [-78, 8], [-72, 11], [-62, 10], [-52, 5], [-50, 0], [-44, -2], [-38, -5],
    [-35, -8], [-39, -14], [-42, -22], [-48, -25], [-53, -34], [-58, -38],
    [-62, -40], [-63, -45], [-68, -50], [-70, -54], [-74, -50], [-73, -44],
    [-73, -37], [-71, -30], [-70, -20], [-75, -15], [-78, -8], [-81, -5],
    [-80, 0], [-78, 8],
  ],
  // Gronland
  [
    [-45, 60], [-50, 65], [-55, 70], [-60, 75], [-50, 82], [-30, 83],
    [-20, 78], [-22, 70], [-35, 65], [-45, 60],
  ],
  // Avustralya
  [
    [113, -22], [114, -27], [118, -34], [125, -32], [132, -32], [138, -35],
    [145, -38], [150, -37], [153, -28], [146, -19], [142, -11], [136, -12],
    [130, -12], [125, -14], [121, -19], [113, -22],
  ],
];

/**
 * Turkiye'nin kaba konturu. Yine DEKORATIF: sinir belgesi degildir, ayrinti
 * seviyesi yalnizca silueti tanitacak kadardir.
 */
export const TURKEY: Ring = [
  [26.3, 41.7], [27.5, 42.1], [28.0, 41.95], [29.0, 41.2], [31.4, 41.1],
  [33.4, 42.0], [35.0, 42.1], [36.3, 41.3], [38.4, 40.9], [40.5, 41.1],
  [41.6, 41.4], [43.0, 41.0], [43.5, 40.6], [44.8, 39.7], [44.0, 39.4],
  [44.4, 38.4], [44.3, 37.9], [44.8, 37.3], [42.5, 37.2], [41.5, 37.1],
  [40.0, 36.8], [38.0, 36.7], [36.7, 36.3], [36.1, 36.0], [35.6, 36.6],
  [34.6, 36.8], [34.0, 36.3], [33.0, 36.1], [32.0, 36.5], [30.6, 36.3],
  [30.3, 36.3], [29.3, 36.7], [28.2, 36.6], [27.2, 37.0], [27.3, 37.7],
  [26.4, 38.3], [26.8, 38.6], [26.7, 39.3], [26.2, 39.5], [26.2, 40.1],
  [27.0, 40.4], [28.0, 40.4], [28.8, 40.6], [29.1, 41.0], [28.0, 41.3],
  [27.0, 41.5], [26.3, 41.7],
];

/** Sahnenin bittigi nokta: Balikesir. Kaba koordinat, konum hizmeti degil. */
export const BALIKESIR: readonly [number, number] = [27.89, 39.65];

const DEG = Math.PI / 180;

/** Ortografik izdusum sonucu. `visible` false ise nokta kurenin arkasindadir. */
export interface Projected {
  /** Kure yariçapi 1 kabul edilerek merkeze gore x (saga pozitif). */
  x: number;
  /** Kure yariçapi 1 kabul edilerek merkeze gore y (yukari pozitif). */
  y: number;
  /** Nokta on yuzde mi? (kosinus mesafe >= 0) */
  visible: boolean;
}

/**
 * Ortografik (kureye disaridan bakis) izdusum.
 *
 * Tek izdusumle hem uzak dunya hem de Turkiye yakin plani cizilir: yakinlasma
 * yariçapi buyuterek yapilir, izdusum degismez. Boylece sahne boyunca kara
 * parcalari tutarli kalir.
 */
export function project(
  lon: number,
  lat: number,
  lon0: number,
  lat0: number,
): Projected {
  const la = lon * DEG;
  const ph = lat * DEG;
  const la0 = lon0 * DEG;
  const ph0 = lat0 * DEG;
  const dl = la - la0;
  const cosC = Math.sin(ph0) * Math.sin(ph) + Math.cos(ph0) * Math.cos(ph) * Math.cos(dl);
  return {
    x: Math.cos(ph) * Math.sin(dl),
    y: Math.cos(ph0) * Math.sin(ph) - Math.sin(ph0) * Math.cos(ph) * Math.cos(dl),
    visible: cosC >= 0,
  };
}

/** [0,1] araligina kirpilmis dogrusal ilerleme. */
export function progress(t: number, from: number, to: number): number {
  if (to === from) return t >= to ? 1 : 0;
  const p = (t - from) / (to - from);
  return p < 0 ? 0 : p > 1 ? 1 : p;
}

/** Yumusak giris/cikis (smoothstep). */
export function ease(p: number): number {
  return p * p * (3 - 2 * p);
}

/** Dogrusal karisim. */
export function mix(a: number, b: number, p: number): number {
  return a + (b - a) * p;
}

/** Birim kure uzerinde [lon, lat] -> 3B vektor. */
export function toVec(lon: number, lat: number): [number, number, number] {
  const la = lon * DEG;
  const ph = lat * DEG;
  const c = Math.cos(ph);
  return [c * Math.cos(la), c * Math.sin(la), Math.sin(ph)];
}

/** 3B birim vektor -> [lon, lat]. */
export function toLonLat(v: readonly [number, number, number]): [number, number] {
  return [Math.atan2(v[1], v[0]) / DEG, Math.asin(Math.max(-1, Math.min(1, v[2]))) / DEG];
}

/**
 * Iki cografi nokta arasinda BUYUK DAIRE uzerinde ara nokta (slerp).
 *
 * Duz dogrusal karisim kureyi keser ve yayi icerden gecirir; sahnedeki ag
 * yaylari bu yuzden slerp ile ornenir.
 */
export function slerpLonLat(
  a: readonly [number, number],
  b: readonly [number, number],
  t: number,
): [number, number] {
  const va = toVec(a[0], a[1]);
  const vb = toVec(b[0], b[1]);
  let dot = va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2];
  dot = Math.max(-1, Math.min(1, dot));
  const om = Math.acos(dot);
  if (om < 1e-6) return [a[0], a[1]];
  const s = Math.sin(om);
  const ka = Math.sin((1 - t) * om) / s;
  const kb = Math.sin(t * om) / s;
  return toLonLat([
    va[0] * ka + vb[0] * kb,
    va[1] * ka + vb[1] * kb,
    va[2] * ka + vb[2] * kb,
  ]);
}

/**
 * Pencere fonksiyonu: [a,b] arasinda 0->1 yukselir, [b,c] arasinda 1 kalir,
 * [c,d] arasinda 1->0 iner. Katmanlarin birbirine karismasi (cross-dissolve)
 * bununla kurulur.
 */
export function window4(t: number, a: number, b: number, c: number, d: number): number {
  if (t <= a || t >= d) return 0;
  if (t < b) return ease(progress(t, a, b));
  if (t <= c) return 1;
  return 1 - ease(progress(t, c, d));
}
