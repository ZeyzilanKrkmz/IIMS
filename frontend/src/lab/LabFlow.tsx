/*
 * LabFlow - ozgun veri gorsellestirme denemesi (dataviz skill).
 *
 * Is: "buyukluk" (haftalik belge yogunlugu). Tek seri oldugu icin:
 *  - Renk = tek-hue SEQUENTIAL ramp (dusuk->yuksek: sonuk kobalt -> parlak kobalt).
 *    Kategorik degil, bu yuzden hue dongusu/CVD-cift ayrimi gerekmez.
 *  - Tek zirve, ayrilmis ASIT vurgusuyla + dogrudan etiketle isaretlenir
 *    (renk tek gosterge degil: etiket + tablo gorunumu de var).
 *  - Hover tooltip, x-ekseni, 2px yuzey boslugu, 4px yuvarlak veri-uclari.
 *  - Tablo gorunumu: renk-olmayan erisim yolu (dataviz erisim gecisi).
 *
 * Veri SENTETIK demodur; gercek basvuru sayilari degildir.
 */
import { useState } from "react";

interface Week {
  readonly week: number;
  readonly count: number;
}

// Sentetik: 12 haftalik EK-1 yuklemesi (MOCK).
const DATA: readonly Week[] = [
  { week: 1, count: 4 },
  { week: 2, count: 9 },
  { week: 3, count: 14 },
  { week: 4, count: 22 },
  { week: 5, count: 31 },
  { week: 6, count: 47 },
  { week: 7, count: 63 },
  { week: 8, count: 58 },
  { week: 9, count: 39 },
  { week: 10, count: 26 },
  { week: 11, count: 17 },
  { week: 12, count: 8 },
];

const MAX = Math.max(...DATA.map((d) => d.count));
const PEAK_WEEK = DATA.find((d) => d.count === MAX)?.week;

// Sonuk kobalt (#2d4a7a) -> parlak kobalt (#6c9bff) arasinda sequential lerp.
const LOW = [45, 74, 122];
const HIGH = [108, 155, 255];
function rampColor(t: number): string {
  const c = LOW.map((lo, i) => Math.round(lo + (HIGH[i] - lo) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export function LabFlow() {
  const [view, setView] = useState<"chart" | "table">("chart");
  const [hover, setHover] = useState<number | null>(null);

  return (
    <section className="lab-flow" style={{ "--cols": DATA.length } as React.CSSProperties}>
      <div className="lab-flow__head">
        <div>
          <h1 className="lab-flow__title">Belge akışı</h1>
          <p className="lab-flow__sub">
            Dönem boyunca haftalık EK-1 yükleme yoğunluğu. Yoğunluk arttıkça renk
            sönük kobalttan parlak kobalta geçer; dönemin zirvesi asit sarısıyla
            ve etiketle ayrıca işaretlenir.
          </p>
        </div>

        <div className="lab-flow__toggle" role="group" aria-label="Görünüm">
          <button
            type="button"
            aria-pressed={view === "chart"}
            onClick={() => setView("chart")}
          >
            Grafik
          </button>
          <button
            type="button"
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
          >
            Tablo
          </button>
        </div>
      </div>

      {view === "chart" ? (
        <>
          <div className="lab-chart" role="img" aria-label={`Haftalık EK-1 yükleme yoğunluğu, 12 hafta. Zirve: ${PEAK_WEEK}. hafta, ${MAX} belge.`}>
            {DATA.map((d) => {
              const isPeak = d.count === MAX;
              const h = (d.count / MAX) * 100;
              return (
                <div
                  key={d.week}
                  className="lab-bar"
                  tabIndex={0}
                  aria-label={`${d.week}. hafta: ${d.count} belge`}
                  onMouseEnter={() => setHover(d.week)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(d.week)}
                  onBlur={() => setHover(null)}
                  style={{
                    height: `${h}%`,
                    background: isPeak ? "var(--lab-acid)" : rampColor(d.count / MAX),
                  }}
                >
                  {isPeak && <span className="lab-bar__peak">{d.count}</span>}
                  {hover === d.week && !isPeak && (
                    <span className="lab-chart__tip">
                      {d.week}. hafta - {d.count} belge
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="lab-xaxis" aria-hidden="true">
            {DATA.map((d) => (
              <span key={d.week}>{d.week}</span>
            ))}
          </div>

          <div className="lab-legend">
            <span>
              <i style={{ background: rampColor(0.2) }} /> Düşük yoğunluk
            </span>
            <span>
              <i style={{ background: rampColor(1) }} /> Yüksek yoğunluk
            </span>
            <span>
              <i style={{ background: "var(--lab-acid)" }} /> Dönem zirvesi ({PEAK_WEEK}. hafta)
            </span>
          </div>
        </>
      ) : (
        <table className="lab-table">
          <caption>Haftalık EK-1 yükleme sayısı (sentetik demo).</caption>
          <thead>
            <tr>
              <th scope="col">Hafta</th>
              <th scope="col">Belge sayısı</th>
              <th scope="col">Durum</th>
            </tr>
          </thead>
          <tbody>
            {DATA.map((d) => (
              <tr key={d.week}>
                <td>{d.week}</td>
                <td>{d.count}</td>
                <td>{d.count === MAX ? "Dönem zirvesi" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="lab-demo-note">
        <b>DEMO</b> Tüm sayılar sentetiktir; gerçek başvuru verisi değildir.
      </p>
    </section>
  );
}
