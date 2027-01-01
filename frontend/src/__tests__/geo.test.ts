import { describe, expect, it } from "vitest";
import { BALIKESIR, LANDMASSES, TURKEY, ease, mix, progress, project } from "@/lib/geo";

/**
 * Acilis sahnesinin cografya katmaninin SOZLESMESI.
 *
 * Burada olculen sey kartografik dogruluk DEGILDIR - veri bilerek kabadir ve
 * dekoratiftir. Olculen sey su: izdusum matematigi dogru mu (kurenin arka yuzu
 * gercekten gizleniyor mu, merkez gercekten merkeze dusuyor mu) ve konturlar
 * kapali/tutarli mi? Sahne bunlara dayanarak ciziliyor.
 */

describe("Ortografik izdusum", () => {
  it("bakis merkezi ekran merkezine duser", () => {
    const p = project(27.89, 39.65, 27.89, 39.65);
    expect(p.x).toBeCloseTo(0, 10);
    expect(p.y).toBeCloseTo(0, 10);
    expect(p.visible).toBe(true);
  });

  it("kurenin ARKA yuzu gorunmez isaretlenir", () => {
    // Balikesir'in tam karsisi (antipod): gorunur olmamali.
    const anti = project(BALIKESIR[0] - 180, -BALIKESIR[1], BALIKESIR[0], BALIKESIR[1]);
    expect(anti.visible).toBe(false);
  });

  it("birim kure disina tasmaz", () => {
    for (const lon of [-180, -90, 0, 90, 179]) {
      for (const lat of [-85, -30, 0, 30, 85]) {
        const p = project(lon, lat, 35, 39);
        expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(1.0000001);
      }
    }
  });

  it("Turkiye'ye bakarken dogu ve bati uc noktalari birbirinin dogru yaninda kalir", () => {
    const west = project(26.2, 39.5, 35, 39);
    const east = project(44.8, 39.0, 35, 39);
    expect(west.visible && east.visible).toBe(true);
    expect(west.x).toBeLessThan(east.x);
  });
});

describe("Kontur verisi", () => {
  it("Turkiye konturu kapalidir", () => {
    const first = TURKEY[0];
    const last = TURKEY[TURKEY.length - 1];
    expect(last[0]).toBeCloseTo(first[0], 6);
    expect(last[1]).toBeCloseTo(first[1], 6);
  });

  it("butun halkalar kapali ve gecerli derece araligindadir", () => {
    for (const ring of [...LANDMASSES, TURKEY]) {
      expect(ring.length).toBeGreaterThan(3);
      expect(ring[0][0]).toBeCloseTo(ring[ring.length - 1][0], 6);
      expect(ring[0][1]).toBeCloseTo(ring[ring.length - 1][1], 6);
      for (const [lon, lat] of ring) {
        expect(lon).toBeGreaterThanOrEqual(-180);
        expect(lon).toBeLessThanOrEqual(180);
        expect(lat).toBeGreaterThanOrEqual(-90);
        expect(lat).toBeLessThanOrEqual(90);
      }
    }
  });

  it("Balikesir, Turkiye konturunun sinirlari icinde kalir", () => {
    const lons = TURKEY.map((p) => p[0]);
    const lats = TURKEY.map((p) => p[1]);
    expect(BALIKESIR[0]).toBeGreaterThan(Math.min(...lons));
    expect(BALIKESIR[0]).toBeLessThan(Math.max(...lons));
    expect(BALIKESIR[1]).toBeGreaterThan(Math.min(...lats));
    expect(BALIKESIR[1]).toBeLessThan(Math.max(...lats));
  });
});

describe("Zamanlama yardimcilari", () => {
  it("progress araligi [0,1] disina tasmaz", () => {
    expect(progress(0.1, 0.2, 0.6)).toBe(0);
    expect(progress(0.4, 0.2, 0.6)).toBeCloseTo(0.5, 10);
    expect(progress(0.9, 0.2, 0.6)).toBe(1);
  });

  it("sifir uzunluklu aralik sonsuz/NaN uretmez", () => {
    expect(progress(0.5, 0.5, 0.5)).toBe(1);
    expect(progress(0.4, 0.5, 0.5)).toBe(0);
  });

  it("ease uclarda sabit kalir", () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBeCloseTo(0.5, 10);
  });

  it("mix dogrusal karisimdir", () => {
    expect(mix(10, 20, 0)).toBe(10);
    expect(mix(10, 20, 1)).toBe(20);
    expect(mix(10, 20, 0.25)).toBeCloseTo(12.5, 10);
  });
});
