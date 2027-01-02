import { useState, type PointerEvent as ReactPointerEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { resolveTab } from "@/lib/panelTabs";
import { useMotionValue, useSpring, useReducedMotion } from "motion/react";
import styles from "./StudentOverview.module.css";
import { EmptyState } from "@/components/Section";
import { AssistantPanel } from "@/components/AssistantPanel";
import { Button } from "@/components/Button";
import { RouteLine } from "@/components/RouteLine";
import { DocumentStack } from "@/components/DocumentStack";
import { Upload } from "@/components/Upload";
import { RouteSendButton, type SendResult } from "@/components/RouteSendButton";
import { TextField } from "@/components/TextField";
import { StatusBadge } from "@/components/StatusBadge";
import { GradientText } from "@/components/GradientText";
import { PosterWindow, PosterLabel } from "@/components/PosterWindow";
import { Tilt3D } from "@/components/Tilt3D";
import { Ribbon } from "@/components/Ribbon";
import { BentoGrid, BentoCard, BentoLayer } from "@/components/Bento";
import { Odometer } from "@/components/Odometer";
import { NumberField } from "@/components/NumberField";
import { AnimatedCheckbox } from "@/components/AnimatedCheckbox";
import { TextDisperse } from "@/components/TextDisperse";
import { RowCardList, RowCard } from "@/components/RowCard";
import { LiveDot } from "@/components/LiveDot";
import { IconMorph } from "@/components/IconMorph";
import { IconPending, IconCheck } from "@/components/icons";
import { TILT_SPRING } from "@/lib/motion";
import { useAuditLedger } from "@/lib/useAuditLedger";
import { useApplicationState, applicationQueryKey } from "@/lib/useApplicationState";
import { ApiError } from "@/lib/api";
import { submitRevisionToCommission, DEMO_APP_ID } from "@/lib/submitRevision";
import { applicationStatus } from "@/lib/status";
import { summarize, metaFor } from "@/mock/audit";
import {
  STUDENT_ROUTE,
  STUDENT_DOCUMENTS,
  STUDENT_ACTIVITY,
  EK1_REVISIONS,
  type RouteStage,
  type ActivityEntry,
} from "@/mock/workflow";

/** M26 kapsaminda bir stajin alabilecegi isgunu araligi (S1 penceresi). */
const MIN_WORKDAYS = 1;
const MAX_WORKDAYS = 60;

/**
 * Ogrenci Genel Bakis (docs/DESIGN.md s.7.1).
 *
 * Yerlesim bento izgaradir, ancak s.3 geregi yogunluk FERAH tutulur: hucreler
 * genis, kart sayisi az. Veriler MOCK; rota asamalari veri listesinden gelir,
 * bilinmeyen asamalar "durum bilinmiyor" olarak isaretlenir (uydurma progress
 * yok).
 */
export function StudentOverview() {
const navigate = useNavigate();
  /*
   * Etkin sekme adresten gelir (/student/rota). Bilinmeyen parca ILK sekmeye
   * duser; sekme yalnizca hangi bolumun gosterildigini degistirir, veriyi ya
   * da yetkiyi degil.
   */
  const { tab: tabParam } = useParams();
  const tab = resolveTab("/student", tabParam);
  // Aktif revizyonun gercek denetimi (backend). fixture null ise sorgu calismaz.
  const activeRevision = EK1_REVISIONS.find((r) => r.active) ?? EK1_REVISIONS[0];
  const audit = useAuditLedger(activeRevision.fixture, `audit-${activeRevision.id}`);
  const ledger = audit.data ?? null;
  const summary = ledger ? summarize(ledger) : null;
  const auditLoading = audit.isLoading && activeRevision.fixture !== null;
  const auditError = audit.isError ? (audit.error as ApiError) : null;
  const firstFail = ledger?.results.find((r) => r.decision === "FAIL") ?? null;
  const firstFailMeta = firstFail ? metaFor(firstFail.rule_code) : null;
  const activeStage = STUDENT_ROUTE.find((s) => s.state === "active");

  // Afis illustrasyonunun katman parallax'i icin yumusatilmis imlec konumu.
  const reduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const artX = useSpring(rawX, TILT_SPRING);
  const artY = useSpring(rawY, TILT_SPRING);

  // Yerel on kontrol (M26 isgunu beyani). HICBIR YERE GONDERILMEZ.
  const [workdays, setWorkdays] = useState(20);
  const [confirmed, setConfirmed] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);

  // Basvuru alanlari: artik sabit DEMO degil, ogrenci girer (G-05 guard bunlari
  // sunucuda zorunlu kilar). Staj turu RESMI ENUM'u PENDING (docs/02) oldugu icin
  // uydurma liste sunmak yerine serbest metin + "resmi liste henuz yok" notu verilir.
  const [organizationName, setOrganizationName] = useState("");
  const [internshipType, setInternshipType] = useState("");
  // Uzunluk sinirlari backend sozlesmesiyle ayni (kurum <=200, tur <=100). Zorunlu-bos
  // icin kirmizi hata PESIN gosterilmez (pristine alani alarma bogmaz); gonder butonu
  // devre disi kalir. Asiri uzunluk hatasi ise her zaman gorunur.
  const orgTooLong = organizationName.length > 200;
  const typeTooLong = internshipType.length > 100;
  const orgError = orgTooLong ? "Kurum adı en fazla 200 karakter olabilir." : null;
  const typeError = typeTooLong ? "Staj türü en fazla 100 karakter olabilir." : null;
  const canSend =
    organizationName.trim().length > 0 && internshipType.trim().length > 0 && !orgTooLong && !typeTooLong;

  // Basvuru durumu artik acilista backend'den geri okunur (TASK-022). Tek gercek
  // kaynak bu sorgudur: 403 safe-denial -> null (henuz gorunur basvuru yok) -> ekran
  // mock akisini gosterir. Boylece sayfa yenilense de sunucuda duran durum geri gelir
  // (backend in-memory oldugu icin yalnizca sunucu yeniden baslayana kadar).
  const queryClient = useQueryClient();
  const appQuery = useApplicationState(DEMO_APP_ID);
  const appState = appQuery.data ?? null;
  const statusView = appState ? applicationStatus(appState.status) : null;
  // Acilista durum geri-okumasi 403 DISI bir hatayla dusduyse (ag/5xx), bunu sessizce
  // gecistirmeyiz: ekran mock akisina duser ama kullaniciya durumun okunamadigini acikca
  // soyleriz. 403 safe-denial hook'ta null'a cozuldugu icin BURAYA HATA OLARAK GELMEZ
  // ("durum yok" bir hata degildir), dolayisiyla uyari yalnizca gercek okuma hatasinda cikar.
  const appReadError = appQuery.isError ? (appQuery.error as ApiError) : null;

  async function handleSendRevision(): Promise<SendResult> {
    const outcome = await submitRevisionToCommission({
      internshipType: internshipType.trim(),
      organizationName: organizationName.trim(),
    });
    // Sunucunun dondurdugu gercek durumu ayni cache anahtarina yaz (ek istek yok;
    // sahte onay degil, gonderim yanitinin kendisi). staleTime Infinity bunu korur.
    if (outcome.state) {
      queryClient.setQueryData(applicationQueryKey(DEMO_APP_ID), outcome.state);
    }
    return { ok: outcome.ok, message: outcome.message };
  }

  // Rota: gercek durum bilindiginde "komisyon" asamasinin NOTU sunucu durumunu
  // tasir. Asama DURUMU (done/active/..) repaint EDILMEZ: resmi gecis tanimi
  // PROPOSED oldugundan uydurma ilerleme atanmaz (s.7.1).
  const route: RouteStage[] = appState
    ? STUDENT_ROUTE.map((s) =>
        s.id === "commission"
          ? {
              ...s,
              note: `Başvuru gönderildi — sunucu durumu: ${appState.status} (sürüm ${appState.version})`,
            }
          : s,
      )
    : STUDENT_ROUTE;

  // Gercek gonderim, "Son hareketler"e gercek bir kayit dusurur (mock degil).
  const liveActivity: ActivityEntry[] = appState
    ? [
        {
          id: "live-submit",
          at: "şimdi",
          text: `Komisyona gönderildi — sunucu durumu: ${appState.status} (sürüm ${appState.version})`,
          kind: "note",
        },
      ]
    : [];

  const workdayError =
    Number.isNaN(workdays) || workdays < MIN_WORKDAYS || workdays > MAX_WORKDAYS
      ? `İş günü ${MIN_WORKDAYS}–${MAX_WORKDAYS} aralığında olmalı. Girilen değer bu aralıkta değil.`
      : null;

  const activity = [...liveActivity, ...STUDENT_ACTIVITY].filter((a) => !dismissed.includes(a.id));

  /*
   * Durum gostergesi TEK yerde kurulur ve hem "Ozet" hem "Rota" sekmesinde
   * ayni degisken cizilir. Iki sekmede iki ayri kopya dursaydi biri otekinden
   * ayrisabilir ve ekran durum hakkinda iki farkli sey soyleyebilirdi.
   */
  const statusIndicator = statusView ? (
    <StatusBadge
      tone={statusView.tone}
      glyph={statusView.glyph}
      label={`Başvuru durumu: ${statusView.label} · sürüm ${appState?.version}`}
    />
  ) : appReadError ? (
    <StatusBadge tone="error" glyph="⚠" label="Başvuru durumu okunamadı" />
  ) : activeStage ? (
    <LiveDot state="live" label={`Etkin aşama: ${activeStage.label}`} />
  ) : null;

  // Ozet'te tek bakista gorunsun diye en son hareket; tam liste "Hareketler"de.
  const latestActivity = activity[0];

  function trackArt(event: ReactPointerEvent<HTMLDivElement>) {
    if (reduced) return;
    const rect = event.currentTarget.getBoundingClientRect();
    rawX.set((event.clientX - rect.left) / rect.width - 0.5);
    rawY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function resetArt() {
    rawX.set(0);
    rawY.set(0);
  }

  const counts = summary
    ? [
        { key: "pass", value: summary.pass, label: "Uygun", cls: styles.countPass },
        { key: "fail", value: summary.fail, label: "Uygun değil", cls: styles.countFail },
        { key: "review", value: summary.review, label: "İnceleme gerekli", cls: styles.countReview },
        { key: "na", value: summary.notEvaluated, label: "Değerlendirilmedi", cls: styles.countNa },
      ]
    : [];

  return (
    <>
      {/*
        Afisli hero YALNIZCA ilk sekmede. Her sekmede tekrarlansa ekranin
        yarisini kaplar ve asil icerigi asagi iter; diger sekmelerde yerine
        ayni baglami tasiyan tek satirlik serit durur (hicbir bilgi kaybolmaz).
      */}
      {tab !== "ozet" && (
        <p className={styles.tabContext}>
          <Ribbon>2026 Yaz Dönemi · Başvuru BSV-2026-0147</Ribbon>
        </p>
      )}

      {tab === "ozet" && (
      <header className={styles.hero}>
        <div className={styles.heroText}>
          <Ribbon>2026 Yaz Dönemi · Başvuru BSV-2026-0147</Ribbon>
          {/*
            Bolumler ayri sekmelere bolundugu icin basvuru durumu artik yalniz
            "Rota" sekmesinde kaliyordu. Ozet'te de tek bakista gorunsun diye
            ayni gosterge ve en son hareket burada ozetlenir; tam rota
            "Rota", tam liste "Hareketler" sekmesindedir.
          */}
          {(statusIndicator || latestActivity) && (
            <div className={styles.heroStatus}>
              {statusIndicator}
              {latestActivity && (
                <p className={styles.heroStatusLast}>
                  <span className={styles.heroStatusAt}>{latestActivity.at}</span>
                  {latestActivity.text}
                </p>
              )}
            </div>
          )}
          <h2 className={styles.heroTitle}>
            Rotanızda <GradientText>bir düzeltme</GradientText> var.
          </h2>
          <p className={styles.heroLead}>
            {auditLoading
              ? "EK-1 revizyonunuzun makine denetimi sonucu sunucudan yükleniyor."
              : auditError
                ? "Makine denetimi sonucu şu an alınamadı. Bu, maddelerin uygun olduğu anlamına gelmez; yalnızca sonuç okunamadı."
                : summary
                  ? `EK-1 formunuzun son revizyonu için makine denetimi çalıştı. ${summary.total} maddenin ${summary.evaluatedK}’i değerlendirildi; ${summary.notEvaluated} madde görsel motor hazır olmadığı için değerlendirilmedi. Makine sonucu komisyon kararı değildir.`
                  : "Bu revizyon için saklanmış bir makine denetimi kaydı yok."}
          </p>
        </div>
        <Tilt3D max={9} lift={26} sheen={false} sceneClassName={styles.heroArtScene}>
          <div className={styles.heroArt} onPointerMove={trackArt} onPointerLeave={resetArt}>
            <PosterWindow
              letters="STAJ"
              tone="teal"
              px={artX}
              py={artY}
              ariaLabel="Kampüs Rotası — staj süreci görseli (şematik, sentetik)"
              topLabel={<PosterLabel title="Kampüs" note="Rotası" />}
              bottomLabel={<PosterLabel title="2026 Yaz" note="EK-1 revizyon 2" />}
            />
          </div>
        </Tilt3D>
      </header>
      )}

      <BentoGrid>
        {/* ===================== ÖZET ===================== */}
        {tab === "ozet" && (
          <>
          {/* ---------- Siradaki is ---------- */}
          <BentoCard width={7} tall ink strong ariaLabel="Sıradaki iş">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrowInk} hud-mark`}>Tek ve en önemli adım</span>
              <h3 className={styles.nextTitle}>
                {firstFailMeta
                  ? `EK-1’de “${firstFailMeta.title}” alanını düzeltip yeni revizyon yükleyin`
                  : "EK-1 revizyonunuzu gözden geçirip gerekiyorsa yeni sürüm yükleyin"}
              </h3>
            </BentoLayer>
            <BentoLayer depth={1}>
              <p className={styles.nextBody}>
                {auditLoading
                  ? "Makine denetimi sonucu yükleniyor; düzeltme gereken madde belirlenince burada görünecek."
                  : auditError
                    ? "Makine denetimi sonucu alınamadığı için düzeltme önerisi gösterilemiyor. Sonuç okunamadı; maddeler uygun sayılmaz."
                    : firstFail && firstFailMeta
                      ? `Madde ${firstFailMeta.matter_no} (${firstFailMeta.title}) “uygun değil” sonucu aldı: ${
                          firstFail.safe_explanation ?? "ayrıntı için bulgulara bakın"
                        } Düzeltme sonrası denetim yeni revizyon üzerinde yeniden çalışır.`
                      : "Makine denetimi bu revizyonda değerlendirilen maddelerde hata bulmadı. Görsel (V) ve yapı (H) maddeleri henüz değerlendirilmez; komisyon kararı makine sonucundan ayrıdır."}
              </p>
            </BentoLayer>
            <BentoLayer depth={2} className={styles.nextActions}>
              <TextField
                label="Staj yapılacak kurum"
                value={organizationName}
                onChange={setOrganizationName}
                placeholder="Örn. bir firma veya kurum adı"
                maxLength={200}
                hint="Başvuruda beyan edilen kurumun adı."
                error={orgError}
              />
              <TextField
                label="Staj türü"
                value={internshipType}
                onChange={setInternshipType}
                placeholder="Örn. zorunlu / gönüllü"
                maxLength={100}
                hint="Resmî staj türü listesi henüz tanımlı değil (PENDING); şimdilik serbest metindir."
                error={typeError}
              />
              <RouteSendButton
                label="Revizyonu komisyona gönder"
                idleHint={
                  canSend
                    ? "Gönderim gerçek workflow uç noktasına gider; sonucu sunucu belirler. Kimlik bu sürümde DEMO'dur, gerçek giriş yoktur. Başvuru bir kez oluşunca kurum/tür değişmez."
                    : "Göndermeden önce kurum adını ve staj türünü girin."
                }
                onSend={handleSendRevision}
                disabled={!canSend}
              />
            </BentoLayer>
          </BentoCard>

          {/* ---------- Madde ozeti ---------- */}
          <BentoCard width={5} tall strong ariaLabel="EK-1 madde özeti">
            <BentoLayer depth={1}>
              <div className={styles.cardHead}>
                <div>
                  <span className={`${styles.cardEyebrow} hud-mark`}>Makine denetimi</span>
                  <h3 className={styles.cardTitle}>EK-1 madde özeti</h3>
                </div>
                <LiveDot state="busy" label="revizyon 2" />
              </div>
            </BentoLayer>

            <BentoLayer depth={2}>
              {auditLoading ? (
                <p className={styles.countsNote} role="status">
                  Sonuç yükleniyor; sayılar sunucudan geldiğinde görünecek.
                </p>
              ) : auditError ? (
                <p className={styles.countsNote} role="alert">
                  Sonuç alınamadı{auditError.reasonCode ? ` (${auditError.reasonCode})` : ""}; sayılar
                  gösterilemiyor. Boş alan “uygun” anlamına gelmez.
                </p>
              ) : summary ? (
                <div className={styles.counts}>
                  {counts.map((c) => (
                    <div key={c.key} className={`${styles.count} ${c.cls}`}>
                      <span className={styles.countValue}>
                        <Odometer value={c.value} ariaLabel={c.label} />
                      </span>
                      <span className={styles.countLabel}>{c.label}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.countsNote}>Bu revizyon için denetim kaydı yok.</p>
              )}
            </BentoLayer>

            <BentoLayer depth={1}>
              {summary && (
                <p className={styles.countsNote}>
                  Toplam {summary.total} aktif madde. “Değerlendirilmedi”, maddenin geçtiği anlamına
                  gelmez: görsel (V) ve yapı (H) maddeleri için motor henüz yok.
                </p>
              )}
              <Button variant="secondary" onClick={() => navigate("/commission")}>
                Madde madde bulgulara bak
              </Button>
            </BentoLayer>
          </BentoCard>
          </>
        )}

        {/* ===================== ROTA ===================== */}
        {tab === "rota" && (
          <>
          {/* ---------- Rota ---------- */}
          <BentoCard width={12} strong ariaLabel="Staj rotası">
            <BentoLayer depth={1}>
              <div className={styles.cardHead}>
                <div>
                  <span className={`${styles.cardEyebrow} hud-mark`}>Rota</span>
                  <h3 className={styles.cardTitle}>Staj sürecinde neredesiniz?</h3>
                </div>
                {statusIndicator}
              </div>
            </BentoLayer>
            {appReadError && (
              <BentoLayer depth={1}>
                <p className={styles.countsNote} role="alert">
                  Başvuru durumu sunucudan şu an okunamadı
                  {appReadError.reasonCode ? ` (${appReadError.reasonCode})` : ""}. Aşağıda
                  gösterilen süreç akışı sunucudaki güncel durumu yansıtmayabilir; bu, başvurunun
                  ilerlediği ya da onaylandığı anlamına gelmez.
                </p>
              </BentoLayer>
            )}
            <BentoLayer depth={2}>
              <RouteLine stages={route} ariaLabel="Staj süreci aşamaları" />
            </BentoLayer>
            <BentoLayer depth={1}>
              <p className={styles.countsNote}>
                Son iki aşamanın resmi geçiş tanımı (kim, hangi koşulda ilerletir) henüz
                doğrulanmadığı için “durum bilinmiyor” olarak gösterilir.
              </p>
            </BentoLayer>
          </BentoCard>

          {/* ---------- Yerel on kontrol (M26) ---------- */}
          <BentoCard width={5} strong ariaLabel="İş günü ön kontrolü">
            <BentoLayer depth={1}>
              <div className={styles.cardHead}>
                <div>
                  <span className={`${styles.cardEyebrow} hud-mark`}>Ön kontrol</span>
                  <h3 className={styles.cardTitle}>İş günü sayınız</h3>
                </div>
                <IconMorph
                  state={confirmed && !workdayError ? "ok" : "none"}
                  icons={{
                    ok: <IconCheck width={18} height={18} />,
                    none: <IconPending width={18} height={18} />,
                  }}
                  label={
                    confirmed && !workdayError
                      ? "Ön kontrol tamam"
                      : "Ön kontrol henüz tamamlanmadı"
                  }
                />
              </div>
            </BentoLayer>

            <BentoLayer depth={2}>
              <NumberField
                label="EK-1’de beyan ettiğiniz iş günü"
                value={workdays}
                onChange={setWorkdays}
                min={MIN_WORKDAYS}
                max={MAX_WORKDAYS}
                hint={`Madde 26 kapsamında ${MIN_WORKDAYS}–${MAX_WORKDAYS} iş günü beklenir.`}
                error={workdayError}
              />
            </BentoLayer>

            <BentoLayer depth={1}>
              <AnimatedCheckbox checked={confirmed} onChange={setConfirmed}>
                Bu sayının EK-1’deki başlangıç ve bitiş tarihleriyle aynı olduğunu kontrol ettim
              </AnimatedCheckbox>
            </BentoLayer>

            <BentoLayer depth={1}>
              <p className={styles.countsNote}>
                Bu alan <strong>yalnızca tarayıcınızda</strong> çalışan bir ön kontroldür; hiçbir
                yere gönderilmez ve resmî Madde 26 değerlendirmesinin yerine geçmez. Resmî sonuç
                yüklediğiniz revizyon üzerinde sunucuda hesaplanır.
              </p>
            </BentoLayer>
          </BentoCard>
          </>
        )}

        {/* ===================== BELGELER ===================== */}
        {tab === "belgeler" && (
          <>
          {/* ---------- Belgeler ---------- */}
          <BentoCard width={7} strong ariaLabel="Belgelerim">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrow} hud-mark`}>Belgeler</span>
              <h3 className={styles.cardTitle}>Belgelerim ne durumda?</h3>
            </BentoLayer>
            <BentoLayer depth={1}>
              <DocumentStack
                documents={STUDENT_DOCUMENTS}
                onAction={(doc) => {
                  if (doc.id === "ek1") navigate("/commission");
                }}
              />
            </BentoLayer>
          </BentoCard>

          {/* ---------- Eksik belge ---------- */}
          <BentoCard width={5} strong ariaLabel="Sigorta bildirimi">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrow} hud-mark`}>Eksik belge</span>
              <h3 className={styles.cardTitle}>Sigorta bildirimi</h3>
            </BentoLayer>
            <BentoLayer depth={1}>
              <Upload
                label="PDF seç"
                hint="Sigorta bildirim belgenizi PDF olarak ekleyin. Sürükleyip bırakabilir ya da butonla seçebilirsiniz."
              />
            </BentoLayer>
          </BentoCard>
          </>
        )}

        {/* ===================== HAREKETLER ===================== */}
        {tab === "hareketler" && (
          <>
          {/* ---------- Son hareketler ---------- */}
          <BentoCard width={7} strong ariaLabel="Son hareketler">
            <BentoLayer depth={1}>
              <span className={`${styles.cardEyebrow} hud-mark`}>Geçmiş</span>
              <h3 className={styles.cardTitle}>Son hareketler</h3>
            </BentoLayer>

            <BentoLayer depth={1}>
              {activity.length === 0 ? (
                <EmptyState
                  title="Görüntülenecek hareket yok"
                  action={
                    dismissed.length > 0 ? (
                      <Button variant="secondary" size="sm" onClick={() => setDismissed([])}>
                        Gizlenenleri geri getir
                      </Button>
                    ) : undefined
                  }
                >
                  {dismissed.length > 0
                    ? "Tüm hareketleri bu oturumda gizlediniz. Kayıtlar silinmedi; geri getirebilirsiniz."
                    : "Başvurunuzda kayıtlı bir işlem bulunmuyor."}
                </EmptyState>
              ) : (
                <RowCardList>
                  {activity.map((a) => (
                    <RowCard key={a.id} columns="auto 1fr auto">
                      <span className={styles.activityAt}>{a.at}</span>
                      <TextDisperse text={a.text} />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDismissed((d) => [...d, a.id])}
                        aria-label={`${a.text} — bu hareketi gizle`}
                      >
                        Gizle
                      </Button>
                    </RowCard>
                  ))}
                </RowCardList>
              )}
            </BentoLayer>

            {dismissed.length > 0 && activity.length > 0 && (
              <BentoLayer depth={1}>
                <p className={styles.countsNote}>
                  {dismissed.length} hareket bu oturumda gizlendi (silinmedi).{" "}
                  <Button variant="ghost" size="sm" onClick={() => setDismissed([])}>
                    Geri getir
                  </Button>
                </p>
              </BentoLayer>
            )}
          </BentoCard>
          </>
        )}
      </BentoGrid>

      {/* SSS asistani (ADR-0007): bilgilendirme amacli, kisisel veri tasimaz. */}
      <AssistantPanel />
    </>
  );
}
