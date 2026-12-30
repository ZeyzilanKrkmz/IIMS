import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import styles from "./AppShell.module.css";
import { DemoBanner } from "./DemoBanner";
import { SPRING_SNAPPY, springFor } from "@/lib/motion";
import { RULE_PACK_VERSION } from "@/mock/audit";

interface Station {
  to: string;
  label: string;
  meta: string;
}

/**
 * Rol duraklari. UYARI (docs/DESIGN.md s.3): bu yalnizca GORUNUM secimidir.
 * Backend object-level authorization ayri bir katmandir ve su an YOKTUR.
 */
const STATIONS: Station[] = [
  { to: "/student", label: "Öğrenci", meta: "Rota ve belgeler" },
  { to: "/commission", label: "Komisyon", meta: "Belge inceleme" },
  { to: "/admin", label: "Yönetici", meta: "Özet ve tablolar" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content">
        İçeriğe atla
      </a>

      <header className={styles.rail}>
        <NavLink to="/student" className={styles.wordmark}>
          <span className={styles.markLine1}>KAMPÜS</span>
          <span className={styles.markLine2}>ROTASI</span>
          <span className={styles.markSub}>Staj Süreç Yönetimi</span>
        </NavLink>

        <p className={styles.navLabel} id="role-nav-label">
          Görünüm
        </p>
        <nav className={styles.nav} aria-labelledby="role-nav-label">
          {STATIONS.map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              className={({ isActive }) =>
                isActive ? `${styles.station} ${styles.stationActive}` : styles.station
              }
            >
              {({ isActive }) => (
                <>
                  {/* Etkin durak gostergesi duraklar arasinda YAY ile kayar
                      (layoutId): yeni bir yuzey belirip kaybolmaz, ayni yuzey
                      yer degistirir - s.10 "anlamli etkilesim". */}
                  {isActive && (
                    <motion.span
                      layoutId="station-active"
                      className={styles.stationGlow}
                      aria-hidden="true"
                      transition={springFor(reduced, SPRING_SNAPPY)}
                    />
                  )}
                  <span className={styles.node} aria-hidden="true" />
                  <span className={styles.stationBody}>
                    {s.label}
                    {isActive && <span className="sr-only"> (etkin görünüm)</span>}
                    <span className={styles.stationMeta}>{s.meta}</span>
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className={styles.railFoot}>
          <span>Kural paketi</span>
          <code>{RULE_PACK_VERSION}</code>
          <span>25 aktif madde · 18 K / 4 V / 3 H</span>
          <span>Yerel çalışır — dış model çağrısı yok</span>
        </div>
      </header>

      <div className={styles.main}>
        <DemoBanner />
        <main id="main-content" className={styles.content}>
          {children}
        </main>
      </div>
    </div>
  );
}
