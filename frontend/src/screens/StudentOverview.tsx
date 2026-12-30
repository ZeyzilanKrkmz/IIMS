/*
 * Öğrenci - Genel Bakış (DESIGN 7.1). TASK-UI-REVISION-001 revizyonu.
 * Ekran üç soru etrafında kurulur:
 *   A. Neredesin?        -> rota (tek "kampüs rotası" anlatımı; hero grafiği kaldırıldı)
 *   B. Sıradaki iş ne?   -> tek ve net birincil eylem
 *   C. Belgelerinin durumu? -> tutarlı belge listesi + ikincil son hareketler
 * CardSwap, eylemi/belgeyi tekrar etmeyen "süreç oryantasyonu" bağlamına taşındı.
 * Veri tamamen MOCK (DESIGN 12, AGENTS invariants).
 */
import { motion, useReducedMotion } from "motion/react";
import { BorderBeam } from "border-beam";
import { DemoBanner } from "../components/DemoBanner";
import { Card } from "../components/Card";
import { RouteLine } from "../components/RouteLine";
import { GradientText } from "../components/GradientText";
import { CardSwap, type SwapItem } from "../components/CardSwap";
import { RouteSendButton } from "../components/RouteSendButton";
import { StatusBadge, type Tone } from "../components/StatusBadge";
import { staggerParent, riseIn, baseTransition } from "../lib/motion";
import {
  STUDENT_NAME,
  ROUTE_STAGES,
  NEXT_ACTION,
  STUDENT_DOCS,
  RECENT_ACTIVITY,
  PROCESS_INFO,
  type DocState,
} from "../mock/student";

const DOC_BADGE: Record<DocState, { tone: Tone; label: string }> = {
  approved: { tone: "success", label: "Onaylandı" },
  submitted: { tone: "info", label: "Gönderildi" },
  missing: { tone: "neutral", label: "Eksik" },
  rejected: { tone: "error", label: "Reddedildi" },
};

/* CardSwap içeriği: süreç oryantasyonu (dekoratif numara yok; aşama etiketi anlamlı) */
const processItems: SwapItem[] = PROCESS_INFO.map((p) => ({
  id: p.id,
  node: (
    <div className="proc-inner">
      <span className="proc-inner__stage">{p.stage}</span>
      <h3 className="proc-inner__title">{p.title}</h3>
      <p className="proc-inner__detail">{p.detail}</p>
    </div>
  ),
}));

export function StudentOverview() {
  const reduce = useReducedMotion();

  return (
    <div className="screen screen--student">
      <DemoBanner />

      {/* Kompakt afiş + A: Neredesin (rota) ilk ekranda */}
      <header className="s-hero">
        <p className="s-hero__eyebrow">Staj süreci - 2026 Güz</p>
        <h1 className="s-hero__title">
          Merhaba {STUDENT_NAME}, <GradientText>rotanda</GradientText> ilerliyorsun.
        </h1>
        <p className="s-hero__lead">
          Nerede olduğunu, sıradaki adımı ve belgelerinin durumunu tek ekranda gör.
        </p>
      </header>

      <section aria-labelledby="locate-h" className="screen__block">
        <h2 id="locate-h" className="screen__h2">
          Neredesin?
        </h2>
        <Card>
          <RouteLine stages={ROUTE_STAGES} />
        </Card>
      </section>

      {/* B: tek ve net birincil eylem */}
      <section aria-labelledby="next-h" className="screen__block">
        <h2 id="next-h" className="screen__h2">
          Şimdi ne yapmalıyım?
        </h2>
        <BorderBeam theme="light" colorVariant="mono" size="pulse-inner" active={!reduce}>
          <Card featured>
            <h3 className="s-next__title">{NEXT_ACTION.title}</h3>
            <p className="s-next__detail">{NEXT_ACTION.detail}</p>
            <RouteSendButton>{NEXT_ACTION.cta}</RouteSendButton>
            <p className="s-next__note">
              Yükleme, AI ön denetimi ve komisyon kararı ayrı aşamalardır; yükleme tek
              başına onay anlamına gelmez.
            </p>
          </Card>
        </BorderBeam>
      </section>

      {/* C: belge durumu (tutarlı liste) + süreç oryantasyonu (CardSwap) */}
      <div className="s-lower">
        <section aria-labelledby="docs-h" className="screen__block">
          <h2 id="docs-h" className="screen__h2">
            Belgelerim
          </h2>
          <Card>
            <motion.ul
              className="docs"
              variants={staggerParent}
              initial="hidden"
              animate="visible"
            >
              {STUDENT_DOCS.map((doc) => {
                const badge = DOC_BADGE[doc.state];
                const attention = doc.state === "missing" && doc.action !== null;
                return (
                  <motion.li
                    key={doc.id}
                    variants={riseIn}
                    transition={baseTransition}
                    className={`docs__row${attention ? " docs__row--attention" : ""}`}
                  >
                    <div className="docs__main">
                      <h3 className="docs__title">{doc.title}</h3>
                      <p className="docs__meta">{doc.lastAction}</p>
                    </div>
                    <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                  </motion.li>
                );
              })}
            </motion.ul>
            <p className="docs__hint">
              Eksik belgeyi yüklemek için yukarıdaki "{NEXT_ACTION.cta}" adımını kullan.
            </p>
          </Card>
        </section>

        <section aria-labelledby="proc-h" className="screen__block">
          <h2 id="proc-h" className="screen__h2">
            Süreç nasıl işliyor?
          </h2>
          <CardSwap items={processItems} label="Süreç bilgilendirme kartları" />
        </section>
      </div>

      {/* Hızlı bağlantılar: her kontrol ayrı sınır/odak (birleşik değil) */}
      <section aria-labelledby="links-h" className="screen__block">
        <h2 id="links-h" className="screen__h2 screen__h2--sub">
          Hızlı bağlantılar
        </h2>
        <nav className="quicklinks" aria-label="Hızlı bağlantılar">
          <a className="quicklink" href="#">
            Staj kılavuzu
          </a>
          <a className="quicklink" href="#">
            Sık sorulanlar
          </a>
          <a className="quicklink" href="#">
            İletişim
          </a>
        </nav>
      </section>

      {/* Son hareketler: ikincil ağırlık */}
      <section aria-labelledby="act-h" className="screen__block s-activity">
        <h2 id="act-h" className="screen__h2 screen__h2--sub">
          Son hareketler
        </h2>
        <ul className="activity">
          {RECENT_ACTIVITY.map((a) => (
            <li key={a.id} className="activity__item">
              <span className="activity__when">{a.when}</span>
              <span className="activity__text">{a.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
