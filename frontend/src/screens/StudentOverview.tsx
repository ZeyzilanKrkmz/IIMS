import { useNavigate } from "react-router-dom";
import styles from "./StudentOverview.module.css";
import { Section, EmptyState } from "@/components/Section";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { RouteLine } from "@/components/RouteLine";
import { DocumentStack } from "@/components/DocumentStack";
import { Upload } from "@/components/Upload";
import { SendRouteButton } from "@/components/SendRouteButton";
import { AnimatedGradientText } from "@/components/AnimatedGradientText";
import { CampusPoster } from "@/components/CampusPoster";
import { Ribbon } from "@/components/Ribbon";
import { MOCK_LEDGER, summarize } from "@/mock/audit";
import { STUDENT_ROUTE, STUDENT_DOCUMENTS, STUDENT_ACTIVITY } from "@/mock/workflow";

/**
 * Ogrenci Genel Bakis (docs/DESIGN.md s.7.1).
 * Veriler MOCK; rota asamalari veri listesinden gelir, bilinmeyen asamalar
 * "durum bilinmiyor" olarak isaretlenir (uydurma progress yok).
 */
export function StudentOverview() {
  const navigate = useNavigate();
  const summary = summarize(MOCK_LEDGER);
  const activeStage = STUDENT_ROUTE.find((s) => s.state === "active");

  return (
    <>
      <header className={styles.hero}>
        <div className={styles.heroText}>
          <Ribbon>2026 Yaz Dönemi · Başvuru BSV-2026-0147</Ribbon>
          <h1 className={styles.heroTitle}>
            Rotanızda <AnimatedGradientText>bir düzeltme</AnimatedGradientText> var.
          </h1>
          <p className={styles.heroLead}>
            EK-1 formunuzun 2. revizyonu için makine denetimi çalıştı. 25 maddenin{" "}
            {summary.evaluatedK}’i değerlendirildi; {summary.notEvaluated} madde görsel motor hazır
            olmadığı için değerlendirilmedi. Makine sonucu komisyon kararı değildir.
          </p>
        </div>
        <div className={styles.heroArt}>
          <CampusPoster />
        </div>
      </header>

      <div className={styles.grid}>
        <div className={styles.col}>
          <Section eyebrow="Sıradaki iş" title="Şimdi ne yapmalıyım?" id="next-action">
            <Card tone="ink">
              <div className={styles.nextWrap}>
                <div>
                  <span className={styles.nextLabel}>Tek ve en önemli adım</span>
                  <h3 className={styles.nextTitle}>
                    EK-1’deki e-posta alanını düzeltip yeni revizyon yükleyin
                  </h3>
                  <p className={styles.nextBody}>
                    Madde 4 (öğrenci e-posta ve cep telefonu) “uygun değil” sonucu aldı: e-posta
                    geçerli biçimde değil. Madde 18 ise insan incelemesi bekliyor. Düzeltme sonrası
                    denetim yeni revizyon üzerinde yeniden çalışır.
                  </p>
                </div>
                <div className={styles.nextActions}>
                  <SendRouteButton
                    label="Revizyonu komisyona gönder"
                    idleHint="Gönderim sonucu sunucudan gelir; bu sürümde uç nokta bağlı değildir."
                    onSend={async () => ({
                      ok: false,
                      message:
                        "Gönderilemedi: bu sürümde başvuru gönderme uç noktası yok (backend bağlı değil). Hiçbir kayıt oluşturulmadı.",
                    })}
                  />
                </div>
              </div>
            </Card>
          </Section>

          <Section
            eyebrow="Rota"
            title="Staj sürecinde neredesiniz?"
            aside={activeStage ? `Etkin aşama: ${activeStage.label}` : undefined}
            id="route"
          >
            <Card>
              <RouteLine stages={STUDENT_ROUTE} ariaLabel="Staj süreci aşamaları" />
            </Card>
            <p className={styles.countsNote}>
              Son iki aşamanın resmi geçiş tanımı (kim, hangi koşulda ilerletir) henüz
              doğrulanmadığı için “durum bilinmiyor” olarak gösterilir.
            </p>
          </Section>

          <Section eyebrow="Belgeler" title="Belgelerim ne durumda?" id="documents">
            <DocumentStack
              documents={STUDENT_DOCUMENTS}
              onAction={(doc) => {
                if (doc.id === "ek1") navigate("/commission");
              }}
            />
          </Section>
        </div>

        <div className={styles.col}>
          <Section eyebrow="Makine denetimi" title="EK-1 madde özeti" aside="revizyon 2">
            <div className={styles.counts}>
              <div className={`${styles.count} ${styles.countPass}`}>
                <span className={styles.countValue}>{summary.pass}</span>
                <span className={styles.countLabel}>Uygun</span>
              </div>
              <div className={`${styles.count} ${styles.countFail}`}>
                <span className={styles.countValue}>{summary.fail}</span>
                <span className={styles.countLabel}>Uygun değil</span>
              </div>
              <div className={`${styles.count} ${styles.countReview}`}>
                <span className={styles.countValue}>{summary.review}</span>
                <span className={styles.countLabel}>İnceleme gerekli</span>
              </div>
              <div className={`${styles.count} ${styles.countNa}`}>
                <span className={styles.countValue}>{summary.notEvaluated}</span>
                <span className={styles.countLabel}>Değerlendirilmedi</span>
              </div>
            </div>
            <p className={styles.countsNote}>
              Toplam {summary.total} aktif madde. “Değerlendirilmedi”, maddenin geçtiği anlamına
              gelmez: görsel (V) ve yapı (H) maddeleri için motor henüz yok.
            </p>
            <Button variant="secondary" onClick={() => navigate("/commission")}>
              Madde madde bulgulara bak
            </Button>
          </Section>

          <Section eyebrow="Eksik belge" title="Sigorta bildirimi" id="upload">
            <Upload
              label="PDF seç"
              hint="Sigorta bildirim belgenizi PDF olarak ekleyin. Sürükleyip bırakabilir ya da butonla seçebilirsiniz."
            />
          </Section>

          <Section eyebrow="Geçmiş" title="Son hareketler">
            {STUDENT_ACTIVITY.length === 0 ? (
              <EmptyState title="Henüz hareket yok">
                Başvurunuzda kayıtlı bir işlem bulunmuyor. İlk belgenizi yükleyince burada
                görünecek.
              </EmptyState>
            ) : (
              <Card tight>
                <ul className={styles.activity}>
                  {STUDENT_ACTIVITY.map((a) => (
                    <li key={a.id} className={styles.activityItem}>
                      <span className={styles.activityAt}>{a.at}</span>
                      <span>{a.text}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
