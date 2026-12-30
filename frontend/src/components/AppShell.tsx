/*
 * AppShell / Navigation (DESIGN 8, standart 1/2): urun kabugu, rol bazli
 * navigasyon, gorunur rol baglami, aktif route, mobil menu.
 *
 * ONEMLI: Buradaki rol navigasyonu UX'tir; backend object-level authorization
 * ayri ve zorunludur (DESIGN 3/12, standart 1). Rol renk ile degil metinle de
 * belirtilir (renk tek gosterge degil).
 */
import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { ROLES, roleByPath } from "../lib/roles";
import { DURATION } from "../lib/motion";

export function AppShell() {
  const location = useLocation();
  const activeRole = roleByPath(location.pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const reduce = useReducedMotion();

  return (
    <div className={`shell shell--${activeRole?.density ?? "airy"}`}>
      <a href="#main" className="skip-link">
        İçeriğe atla
      </a>

      <header className="shell__header">
        <div className="shell__brand">
          <span className="shell__mark" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="6" cy="22" r="2.5" />
              <circle cx="22" cy="6" r="2.5" />
              <path d="M8 20 20 8" />
              <path d="M13 6h3v3" />
            </svg>
          </span>
          <span className="shell__title">Kampüs Rotası</span>
        </div>

        <button
          className="shell__menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-nav"
          onClick={() => setMenuOpen((v) => !v)}
        >
          Menü
        </button>

        <nav
          id="primary-nav"
          className={`shell__nav${menuOpen ? " shell__nav--open" : ""}`}
          aria-label="Rol görünümleri"
        >
          {ROLES.map((role) => (
            <NavLink
              key={role.id}
              to={role.path}
              className={({ isActive }) => `shell__link${isActive ? " shell__link--active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <span>{role.label}</span>
                  {isActive && (
                    <motion.span
                      className="shell__link-dot"
                      layoutId={reduce ? undefined : "nav-active"}
                      transition={{ duration: DURATION.fast }}
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </header>

      {activeRole && (
        <div className="shell__context" role="status">
          Aktif görünüm: <strong>{activeRole.label}</strong> rolü (demo)
        </div>
      )}

      <main id="main" className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
