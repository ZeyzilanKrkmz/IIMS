/*
 * Yonetici - Genel Bakis (DESIGN 7.3).
 * Yetkiye uygun ozet + taranabilir tablolar; verisiz durumda anlamli empty state.
 * Yogunluk: kompakt/yapisal. Tum degerler MOCK; gercek metrik degildir.
 */
import { motion } from "motion/react";
import { DemoBanner } from "../components/DemoBanner";
import { Card } from "../components/Card";
import { StatusBadge } from "../components/StatusBadge";
import { StackedBars } from "../components/StackedBars";
import { staggerParent, riseIn, baseTransition } from "../lib/motion";
import { SUMMARY_STATS, STACK_DATA, RULE_CONFIG } from "../mock/admin";

export function AdminOverview() {
  return (
    <div className="screen screen--admin">
      <DemoBanner note="Özet ve grafik örnek değerlerdir; dönem/kategori tanımları raporlama sözleşmesi netleşince bağlanacak." />

      <header className="screen__head screen__head--compact">
        <p className="screen__eyebrow">Yönetim</p>
        <h1 className="screen__title screen__title--sm">Genel bakış</h1>
      </header>

      <motion.ul
        className="stat-grid"
        variants={staggerParent}
        initial="hidden"
        animate="visible"
      >
        {SUMMARY_STATS.map((s) => (
          <motion.li key={s.id} variants={riseIn} transition={baseTransition}>
            <Card as="div">
              <span className="stat__value">{s.value}</span>
              <span className="stat__label">{s.label}</span>
              <span className="stat__hint">{s.hint}</span>
            </Card>
          </motion.li>
        ))}
      </motion.ul>

      <div className="screen__split screen__split--wide">
        <section aria-labelledby="chart-h" className="screen__block">
          <h2 id="chart-h" className="screen__h2">
            Dönem bazlı başvuru sonuçları
          </h2>
          <Card as="div">
            <StackedBars data={STACK_DATA} caption="Dönem bazlı başvuru sonuçları (demo veri)" />
          </Card>
        </section>

        <section aria-labelledby="rules-h" className="screen__block">
          <h2 id="rules-h" className="screen__h2">
            Kural yapılandırması
          </h2>
          <Card as="div">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Kod</th>
                  <th scope="col">Madde</th>
                  <th scope="col">Mod</th>
                  <th scope="col">Durum</th>
                </tr>
              </thead>
              <tbody>
                {RULE_CONFIG.map((row) => (
                  <tr key={row.code}>
                    <td>
                      <code>{row.code}</code>
                    </td>
                    <td>{row.title}</td>
                    <td>
                      <span className="rule-row__mode" data-mode={row.mode}>
                        {row.mode}
                      </span>
                    </td>
                    <td>
                      {row.status === "active" ? (
                        <StatusBadge tone="success">Aktif</StatusBadge>
                      ) : (
                        <StatusBadge tone="neutral">Beklemede</StatusBadge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      </div>

      <section aria-labelledby="empty-h" className="screen__block">
        <h2 id="empty-h" className="screen__h2">
          Sistem uyarıları
        </h2>
        <Card as="div">
          {/* Empty state ornegi (DESIGN 8 / standart 13). */}
          <div className="empty">
            <p className="empty__title">Bekleyen uyarı yok</p>
            <p className="empty__note">
              Yetkine uygun yeni sistem uyarısı geldiğinde burada listelenecek.
            </p>
          </div>
        </Card>
      </section>
    </div>
  );
}
