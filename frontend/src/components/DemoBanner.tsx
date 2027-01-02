import styles from "./DemoBanner.module.css";

/**
 * Kalici durustluk bandi.
 * Bu arayuzdeki her sayi ve her belge sentetiktir; backend baglantisi, kimlik
 * dogrulama ve yetkilendirme YOKTUR. Rol secimi yalnizca bir gorunum tercihidir,
 * guvenlik sinirini temsil etmez (docs/DESIGN.md s.3 ve s.12).
 */
export function DemoBanner() {
  return (
    <div className={styles.banner} role="note">
      <span className={styles.tag}>Demo</span>
      <span className={styles.text}>
        Tüm veriler <strong>sentetik (MOCK)</strong>; gerçek öğrenci, firma, PDF veya komisyon kararı
        yoktur. Backend bağlantısı ve <strong>kimlik doğrulama yok</strong> — rol seçimi yalnızca
        görünüm tercihidir, yetki sınırı değildir.
      </span>
    </div>
  );
}
