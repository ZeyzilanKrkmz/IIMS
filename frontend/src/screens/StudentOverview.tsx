/*
 * Ogrenci - Genel Bakis (DESIGN 7.1).
 * Birincil sorular: neredeyim, simdi ne yapmaliyim, belgelerim ne durumda?
 * Yogunluk: ferah (airy). Baslikta sinirli hareket; veriler MOCK.
 */
import { motion } from "motion/react";
import { DemoBanner } from "../components/DemoBanner";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { RouteLine } from "../components/RouteLine";
import { StatusBadge, type Tone } from "../components/StatusBadge";
import { staggerParent, riseIn, baseTransition } from "../lib/motion";
import {
  STUDENT_NAME,
  ROUTE_STAGES,
  NEXT_ACTION,
  STUDENT_DOCS,
  RECENT_ACTIVITY,
  type DocState,
} from "../mock/student";

const DOC_BADGE: Record<DocState, { tone: Tone; label: string }> = {
  approved: { tone: "success", label: "Onaylandı" },
  submitted: { tone: "info", label: "Gönderildi" },
  missing: { tone: "neutral", label: "Eksik" },
  rejected: { tone: "error", label: "Reddedildi" },
};

export function StudentOverview() {
  return (
    <div className="screen screen--student">
      <DemoBanner />

      <header className="screen__head">
        <p className="screen__eyebrow">Staj süreci</p>
        <h1 className="screen__title">
          Merhaba {STUDENT_NAME}, <span className="screen__title-accent">rotanda</span> ilerliyorsun.
        </h1>
        <p className="screen__lead">
          Aşağıdaki adımlar gerçek süreç verisine bağlanacak; şu an demo verisi gösteriliyor.
        </p>
      </header>

      <section aria-labelledby="route-h" className="screen__block">
        <h2 id="route-h" className="screen__h2">
          Staj rotası
        </h2>
        <Card>
          <RouteLine stages={ROUTE_STAGES} />
        </Card>
      </section>

      <div className="screen__split">
        <section aria-labelledby="next-h" className="screen__block">
          <h2 id="next-h" className="screen__h2">
            Şimdi ne yapmalıyım?
          </h2>
          <Card featured>
            <h3 className="next__title">{NEXT_ACTION.title}</h3>
            <p className="next__detail">{NEXT_ACTION.detail}</p>
            <Button variant="primary">{NEXT_ACTION.cta}</Button>
            <p className="next__note">
              Yükleme, AI denetimi ve komisyon kararı ayrı aşamalardır; yükleme tek
              başına onay anlamına gelmez.
            </p>
          </Card>
        </section>

        <section aria-labelledby="act-h" className="screen__block">
          <h2 id="act-h" className="screen__h2">
            Son hareketler
          </h2>
          <Card>
            <ul className="activity">
              {RECENT_ACTIVITY.map((a) => (
                <li key={a.id} className="activity__item">
                  <span className="activity__when">{a.when}</span>
                  <span className="activity__text">{a.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>

      <section aria-labelledby="docs-h" className="screen__block">
        <h2 id="docs-h" className="screen__h2">
          Belgelerim
        </h2>
        <motion.ul
          className="doc-grid"
          variants={staggerParent}
          initial="hidden"
          animate="visible"
        >
          {STUDENT_DOCS.map((doc) => {
            const badge = DOC_BADGE[doc.state];
            return (
              <motion.li key={doc.id} variants={riseIn} transition={baseTransition} className="doc-grid__item">
                <Card as="div" interactive={doc.action !== null}>
                  <div className="doc-card__top">
                    <h3 className="doc-card__title">{doc.title}</h3>
                    <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                  </div>
                  <p className="doc-card__meta">{doc.lastAction}</p>
                  {doc.action && (
                    <Button variant="secondary">{doc.action}</Button>
                  )}
                </Card>
              </motion.li>
            );
          })}
        </motion.ul>
      </section>
    </div>
  );
}
