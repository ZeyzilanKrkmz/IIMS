import { Link } from "react-router-dom";
import styles from "./Landing.module.css";
import { PosterWindow, PosterLabel } from "@/components/PosterWindow";
import { RULE_PACK_VERSION } from "@/mock/audit";

/*
 * Rol girisleri. Bunlar YETKI DEGIL, yalnizca gorunum secimidir; kimlik
 * dogrulama ve yetkilendirme bu surumde yoktur (AGENTS.md: insan karari ve
 * makine sonucu ayridir, yetkisiz gecis yapilmaz).
 */
const ROLES = [
  {
    to: "/student",
    eyebrow: "Öğrenci",
    title: "Staj rotam",
    note: "EK-1 revizyonlarınız, madde sonuçları ve sıradaki tek adım.",
  },
  {
    to: "/commission",
    eyebrow: "Komisyon",
    title: "Belge inceleme",
    note: "Madde madde makine bulgusu ve bundan ayrı duran komisyon kararı.",
  },
  {
    to: "/admin",
    eyebrow: "Yönetici",
    title: "Genel bakış",
    note: "Başvuru listesi, dönem kırılımı ve yapılandırma işlemleri.",
  },
];

/**
 * Giris sayfasi (docs/DESIGN.md s.2 afis karakteri).
 *
 * Buyuk harf pencereleri + duz renk alani, altinda uc rol girisi. Tanitim
 * iddiasi icermez: sistemin bu surumde NE YAPMADIGI da acikca yazilidir.
 */
export function Landing() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <PosterWindow
          letters="BAUN"
          tone="ink"
          ariaLabel="BAUN — Akıllı Staj Süreç Yönetim Sistemi"
          topLabel={<PosterLabel title="Akıllı Staj" note="Süreç Yönetim Sistemi" />}
          bottomLabel={<PosterLabel title="DEMO" note="sentetik veri · karar vermez" />}
        />
      </header>

      <main className={styles.body}>
        <div className={styles.intro}>
          <h1 className={styles.title}>EK-1 denetimi, kanıtıyla birlikte.</h1>
          <p className={styles.lead}>
            Staj başvurunuzdaki EK-1 formu, {RULE_PACK_VERSION} kural paketindeki 25 aktif madde
            için denetlenir. Her sonuç hangi maddeye, hangi revizyona ve hangi çalıştırmaya ait
            olduğunu taşır.
          </p>
        </div>

        <p className={styles.notice}>
          <strong>Bu bir demodur.</strong> Tüm veriler sentetiktir; gerçek öğrenci, firma, PDF veya
          komisyon kararı yoktur. Kimlik doğrulama ve yetkilendirme bu sürümde yok — aşağıdaki
          seçim bir <strong>görünüm tercihidir, yetki sınırı değildir</strong>. Makine sonucu resmî
          komisyon kararının yerine geçmez.
        </p>

        <nav className={styles.roles} aria-label="Görünüm seçimi">
          {ROLES.map((r) => (
            <Link key={r.to} to={r.to} className={styles.role}>
              <span className={styles.roleEyebrow}>{r.eyebrow}</span>
              <span className={styles.roleTitle}>{r.title}</span>
              <span className={styles.roleNote}>{r.note}</span>
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
