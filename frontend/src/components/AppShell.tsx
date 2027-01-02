import { useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import styles from "./AppShell.module.css";
import { DemoBanner } from "./DemoBanner";
import { GlassPanel } from "./Glass";
import { IconMorph } from "./IconMorph";
import { LiveDot } from "./LiveDot";
import {
  IconBell,
  IconClose,
  IconDocCheck,
  IconGrid,
  IconMessage,
  IconRoute,
  IconSearch,
  IconSettings,
} from "./icons";
import { SPRING_SNAPPY, springFor } from "@/lib/motion";
import { ROLE_HOME, useRoleSession, type ViewRole } from "@/lib/roleSession";
import { RULE_PACK_VERSION } from "@/mock/audit";

interface Station {
  role: ViewRole;
  to: string;
  label: string;
  meta: string;
  icon: ReactNode;
  /** Ust barda gosterilecek sayfa basligi. */
  title: string;
  eyebrow: string;
}

/**
 * Rol duraklari. UYARI (docs/DESIGN.md s.3, s.9.1): bu yalnizca GORUNUM
 * secimidir. Backend object-level authorization ayri bir katmandir ve su an
 * YOKTUR; DemoBanner bunu acikca yazar.
 */
const STATIONS: Station[] = [
  {
    role: "student",
    to: "/student",
    label: "Öğrenci",
    meta: "Rota ve belgeler",
    icon: <IconRoute />,
    eyebrow: "Öğrenci görünümü",
    title: "Staj rotanız",
  },
  {
    role: "commission",
    to: "/commission",
    label: "Komisyon",
    meta: "Belge inceleme",
    icon: <IconDocCheck />,
    eyebrow: "Komisyon görünümü",
    title: "EK-1 belge inceleme",
  },
  {
    role: "admin",
    to: "/admin",
    label: "Yönetici",
    meta: "Özet ve tablolar",
    icon: <IconGrid />,
    eyebrow: "Yönetici görünümü",
    title: "Genel bakış",
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const location = useLocation();
  const { role } = useRoleSession();
  /* Yalnizca secilen rolun durağı: diger paneller menude hic gorunmez. */
  const stations = STATIONS.filter((s) => s.role === role);
  const [hovered, setHovered] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  /*
   * Ray genis mi dar mi? Kullanicinin secimi saklanir: her sayfa aciliste
   * yeniden daraltmak zorunda kalmasin. Varsayilan DAR (ikon raylari).
   */
  const [railOpen, setRailOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("rail-open") === "1";
  });

  function toggleRail() {
    setRailOpen((open) => {
      const next = !open;
      try {
        window.localStorage.setItem("rail-open", next ? "1" : "0");
      } catch {
        // Depolama kapali olabilir; secim yine de bu oturumda gecerlidir.
      }
      return next;
    });
  }

  const current = stations.find((s) => location.pathname.startsWith(s.to));

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content">
        İçeriğe atla
      </a>

      {/* --- Panele yerlesik, daraltilabilir ray --- */}
      <nav
        className={railOpen ? `${styles.rail} ${styles.railOpen}` : styles.rail}
        aria-label="Görünüm seçimi"
      >
        <div className={styles.railHead}>
          <NavLink
            to={role ? ROLE_HOME[role] : "/giris"}
            className={styles.mark}
            aria-label="Kampüs Rotası — başlangıç"
          >
            <span aria-hidden="true">KR</span>
          </NavLink>
          {railOpen && (
            <span className={styles.wordmark} aria-hidden="true">
              Kampüs Rotası
            </span>
          )}
        </div>

        <button
          type="button"
          className={styles.railToggle}
          onClick={toggleRail}
          aria-expanded={railOpen}
          aria-label={railOpen ? "Menüyü daralt" : "Menüyü genişlet"}
        >
          <span className={styles.toggleIcon} aria-hidden="true">
            {railOpen ? "‹" : "›"}
          </span>
          {railOpen && <span className={styles.toggleText}>Daralt</span>}
        </button>

        <div className={styles.nav}>
          {stations.map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              className={({ isActive }) =>
                isActive
                  ? `${styles.station} ${styles.stationActive}`
                  : styles.station
              }
              onPointerEnter={() => setHovered(s.to)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(s.to)}
              onBlur={() => setHovered(null)}
            >
              {({ isActive }) => (
                <>
                  {/* Aktif kapsul duraklar arasinda yaylanarak KAYAR */}
                  {isActive && (
                    <motion.span
                      layoutId="rail-capsule"
                      className={styles.capsule}
                      aria-hidden="true"
                      transition={springFor(reduced, SPRING_SNAPPY)}
                    />
                  )}
                  <span className={styles.stationIcon}>{s.icon}</span>
                  {railOpen && (
                    <span className={styles.stationLabel} aria-hidden="true">
                      {s.label}
                    </span>
                  )}
                  <span className="sr-only">
                    {s.label} — {s.meta}
                    {isActive ? " (etkin görünüm)" : ""}
                  </span>
                  {/* Dar modda etiket yalnizca ipucu olarak gorunur */}
                  {!railOpen && hovered === s.to && (
                    <span className={styles.tip} role="presentation">
                      {s.label}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className={styles.railFoot}>
          <NavLink
            to="/giris"
            className={styles.railBtn}
            aria-label="Rol değiştir"
          >
            <span className={styles.stationIcon} aria-hidden="true">
              ⇄
            </span>
          </NavLink>
          <button
            type="button"
            className={styles.railBtn}
            aria-label={`Bildirimler — bu sürümde bildirim kaynağı yok (kural paketi ${RULE_PACK_VERSION})`}
            disabled
          >
            <span className={styles.stationIcon}>
              <IconBell />
            </span>
          </button>
          <button
            type="button"
            className={styles.railBtn}
            aria-label="Ayarlar — bu sürümde ayar ekranı yok"
            disabled
          >
            <span className={styles.stationIcon}>
              <IconSettings />
            </span>
          </button>
        </div>
      </nav>

      {/* --- Ana sutun --- */}
      <div className={styles.main}>
        <DemoBanner />

        {/* Ust bar: cam yuzey */}
        <GlassPanel
          strong
          as="header"
          className={`${styles.header} hud-corners`}
        >
          <div className={styles.titleBlock}>
            <span className={styles.eyebrow}>
              {current?.eyebrow ?? "Kampüs Rotası"}
            </span>
            <h1 className={styles.title}>
              {current?.title ?? "Kampüs Rotası"}
            </h1>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.action}
              aria-label="Mesajlar — bu sürümde mesaj kaynağı yok"
              disabled
            >
              <span className={styles.stationIcon}>
                <IconMessage />
              </span>
            </button>

            <button
              type="button"
              className={styles.action}
              aria-label="Bildirimler — 2 okunmamış demo bildirimi"
            >
              <span className={styles.stationIcon}>
                <IconBell />
              </span>
              <span className={styles.badge} aria-hidden="true">
                2
              </span>
            </button>

            {/* Arama tetikleyici: ikon iki durum arasinda DONEREK donusur */}
            <button
              type="button"
              className={styles.action}
              aria-expanded={searchOpen}
              aria-label={searchOpen ? "Aramayı kapat" : "Arama"}
              onClick={() => setSearchOpen((v) => !v)}
            >
              <IconMorph
                state={searchOpen ? "close" : "search"}
                icons={{
                  search: <IconSearch width={19} height={19} />,
                  close: <IconClose width={19} height={19} />,
                }}
                label={searchOpen ? "Arama açık" : "Arama kapalı"}
              />
            </button>

            {/* Kullanici: sentetik: gercek kimlik ve oturum YOK */}
            <div className={styles.user}>
              <span className={styles.userAvatar}>
                <span aria-hidden="true">KR</span>
                <span className="sr-only">
                  Demo kullanıcı — gerçek oturum yok
                </span>
                {!reduced && (
                  <motion.span
                    className={styles.userRing}
                    aria-hidden="true"
                    animate={{ scale: [1, 1.18, 1], opacity: [0.9, 0.25, 0.9] }}
                    transition={{
                      duration: 2.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                )}
                {reduced && (
                  <span className={styles.userRing} aria-hidden="true" />
                )}
              </span>
              <span className={styles.userMeta}>
                <span className={styles.userRole}>
                  {current?.label ?? "Görünüm"}
                </span>
                <LiveDot state="live" label="demo oturum" />
              </span>
            </div>
          </div>
        </GlassPanel>

        <main id="main-content" className={styles.content}>
          {children}
        </main>
      </div>
    </div>
  );
}
