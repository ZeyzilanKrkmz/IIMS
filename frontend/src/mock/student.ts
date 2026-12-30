/*
 * MOCK ogrenci verisi - tamamen sentetik (DESIGN 12, AGENTS invariants).
 * Gercek ogrenci/kurum/PDF yok. Rota asamalari ve belge durumlari demo icindir.
 */

export type StageState = "done" | "current" | "upcoming";

export interface RouteStage {
  readonly id: string;
  readonly label: string;
  readonly state: StageState;
}

export type DocState = "approved" | "submitted" | "missing" | "rejected";

export interface StudentDoc {
  readonly id: string;
  readonly title: string;
  readonly state: DocState;
  readonly lastAction: string;
  /** Kartin su an sundugu gercek eylem (demo). */
  readonly action: string | null;
}

export interface ActivityItem {
  readonly id: string;
  readonly when: string;
  readonly text: string;
}

export const STUDENT_NAME = "Demo Öğrenci";

/** DESIGN 7.1: asamalar veriyle belirlenir; bilinmeyene sahte progress atanmaz. */
export const ROUTE_STAGES: readonly RouteStage[] = [
  { id: "apply", label: "Başvuru", state: "done" },
  { id: "approval", label: "Kurum onayı", state: "done" },
  { id: "ek1", label: "EK-1 yükleme", state: "current" },
  { id: "review", label: "Komisyon inceleme", state: "upcoming" },
  { id: "result", label: "Sonuç", state: "upcoming" },
];

/** DESIGN 7.1: "Simdi ne yapmaliyim?" - en onemli yapilabilir sonraki is. */
export const NEXT_ACTION = {
  title: "EK-1 belgesini yükle",
  detail:
    "Kurum onayın tamamlandı. Şimdi imzalı EK-1 formunu yükleyerek komisyon incelemesini başlatabilirsin.",
  cta: "EK-1 yükle",
} as const;

export const STUDENT_DOCS: readonly StudentDoc[] = [
  {
    id: "d-basvuru",
    title: "Başvuru formu",
    state: "approved",
    lastAction: "Onaylandı - 12 Kasım",
    action: null,
  },
  {
    id: "d-onay",
    title: "Kurum onay yazısı",
    state: "approved",
    lastAction: "Onaylandı - 20 Kasım",
    action: null,
  },
  {
    id: "d-ek1",
    title: "EK-1 formu",
    state: "missing",
    lastAction: "Henüz yüklenmedi",
    action: "Yükle",
  },
  {
    id: "d-rapor",
    title: "Staj raporu",
    state: "missing",
    lastAction: "Staj bitiminde açılır",
    action: null,
  },
];

export const RECENT_ACTIVITY: readonly ActivityItem[] = [
  { id: "a1", when: "20 Kasım", text: "Kurum onay yazısı komisyonca onaylandı." },
  { id: "a2", when: "12 Kasım", text: "Başvuru formu onaylandı." },
  { id: "a3", when: "5 Kasım", text: "Staj başvurusu oluşturuldu." },
];
