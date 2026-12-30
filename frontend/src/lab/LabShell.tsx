/*
 * LabShell - deney / showcase kabugu. AppShell'den AYRI: panel navigasyonu,
 * rol baglami ve kurumsal ciddiyet YOK. Kendi koyu editorial yuzeyini kurar.
 *
 * lab.css burada yan-etki olarak import edilir; boylece lab stilleri yalnizca
 * /lab agaci yuklendiginde devreye girer ve `.lab` scope'u disina sizmaz.
 */
import { NavLink, Outlet } from "react-router-dom";
import "../styles/lab.css";

const LAB_LINKS = [
  { to: "/lab", label: "Deneyler", end: true },
  { to: "/lab/rota", label: "Rota", end: false },
  { to: "/lab/akis", label: "Akış", end: false },
] as const;

export function LabShell() {
  return (
    <div className="lab">
      <a href="#lab-main" className="lab-skip">
        İçeriğe atla
      </a>

      <header className="lab-bar">
        <NavLink to="/lab" className="lab-bar__brand" end>
          Kampüs Rotası
          <span className="lab-bar__tag">Lab</span>
        </NavLink>

        <nav className="lab-bar__links" aria-label="Lab deneyleri">
          {LAB_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className="lab-bar__link"
            >
              {l.label}
            </NavLink>
          ))}
          <a className="lab-bar__link" href="/student">
            Panellere dön
          </a>
        </nav>
      </header>

      <main id="lab-main">
        <Outlet />
      </main>
    </div>
  );
}
