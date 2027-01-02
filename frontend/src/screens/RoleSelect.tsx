import { Link } from "react-router-dom";
import styles from "./RoleSelect.module.css";
import { useRoleSession, type ViewRole } from "@/lib/roleSession";
import { RULE_PACK_VERSION } from "@/mock/audit";

/*
 * Rol girisleri. Bunlar YETKI DEGIL, yalnizca gorunum secimidir; kimlik
 * dogrulama ve yetkilendirme bu surumde yoktur (AGENTS.md: insan karari ve
 * makine sonucu ayridir, yetkisiz gecis yapilmaz).
 */
const ROLES: {
  role: ViewRole;
  to: string;
  eyebrow: string;
  title: string;
  note: string;
}[] = [
  {
    role: "student",
    to: "/student",
    eyebrow: "Öğrenci",
    title: "Staj rotam",
    note: "EK-1 revizyonlarınız, madde sonuçları ve sıradaki tek adım.",
  },
  {
    role: "commission",
    to: "/commission",
    eyebrow: "Komisyon",
    title: "Belge inceleme",
    note: "Madde madde makine bulgusu ve bundan ayrı duran komisyon kararı.",
  },
  {
    role: "admin",
    to: "/admin",
    eyebrow: "Yönetici",
    title: "Genel bakış",
    note: "Başvuru listesi, dönem kırılımı ve yapılandırma işlemleri.",
  },
];

/**
 * Gorunum secimi (`/giris`).
 *
 * Karsilama ekrani (`/`) yalnizca afistir; baslik, demo uyarisi ve uc rol
 * girisi BU ekranda durur. Ayrilmasinin nedeni kullanici istegi: karsilama
 * ekraninda afis disinda hicbir sey olmayacak.
 *
 * Icerik aynen tasindi, hicbir cumle kisaltilmadi: demo uyarisi rol secilmeden
 * ONCE, tam metniyle burada durur (AGENTS.md durustluk siniri).
 */
export function RoleSelect() {
  const { selectRole } = useRoleSession();
  return (
    <div className={`${styles.page} hud-corners hud-on-ink`}>
      <div className={styles.grid} aria-hidden="true" />

      <main className={styles.body}>
        <Link to="/" className={styles.back}>
          <span aria-hidden="true">←</span> Karşılama ekranı
        </Link>

        <div className={styles.intro}>
          <h1 className={styles.title}>EK-1 denetimi, kanıtıyla birlikte.</h1>
          <p className={styles.lead}>
            Staj başvurunuzdaki EK-1 formu, {RULE_PACK_VERSION} kural
            paketindeki 25 aktif madde için denetlenir. Her sonuç hangi maddeye,
            hangi revizyona ve hangi çalıştırmaya ait olduğunu taşır.
          </p>
        </div>

        <p className={styles.notice}>
          <strong className={styles.noticeLead}>Bu bir demodur.</strong> Tüm
          veriler sentetiktir; gerçek öğrenci, firma, PDF veya komisyon kararı
          yoktur. Kimlik doğrulama ve yetkilendirme bu sürümde yok — aşağıdaki
          seçim yalnızca seçtiğiniz rolün panelini gösterir ve bir{" "}
          <strong>görünüm tercihidir, yetki sınırı değildir</strong>. Makine
          sonucu resmî komisyon kararının yerine geçmez.
        </p>

        <nav className={styles.roles} aria-label="Görünüm seçimi">
          {ROLES.map((r) => (
            <Link
              key={r.to}
              to={r.to}
              className={styles.role}
              onClick={() => selectRole(r.role)}
            >
              <span className={styles.roleEyebrow}>
                <span className={styles.roleDot} aria-hidden="true" />
                {r.eyebrow}
              </span>
              <span className={styles.roleTitle}>{r.title}</span>
              <span className={styles.roleNote}>{r.note}</span>
              <span className={styles.roleArrow} aria-hidden="true">
                →
              </span>
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
