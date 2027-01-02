/*
 * DEMO/MOCK surec verisi. Gercek ogrenci, firma, PDF, imza veya komisyon karari
 * icermez; tum isim/kurum uydurma ve sentetiktir.
 *
 * ONEMLI (docs/DESIGN.md s.7.1): rota asamalari VERIYLE belirlenir. Resmi gecisler
 * ve sorumlular docs/00 s.3'te PROPOSED/PENDING oldugu icin buradaki asama listesi
 * bir URUN TASLAGIdir, dogrulanmis resmi is akisi degildir. Bilinmeyen asamaya
 * uydurma progress atanmaz: durumu bilinmeyen asama "unknown" olarak isaretlenir.
 */

export type StageState = "done" | "active" | "blocked" | "upcoming" | "unknown";

export interface RouteStage {
  id: string;
  label: string;
  state: StageState;
  /** Kisa, gercek duruma dayali aciklama. */
  note?: string;
}

export const STUDENT_ROUTE: RouteStage[] = [
  { id: "application", label: "Başvuru", state: "done", note: "Form alındı" },
  { id: "documents", label: "Belge yükleme", state: "done", note: "EK-1 revizyon 2" },
  { id: "machine-audit", label: "Makine denetimi", state: "active", note: "25 maddenin 18'i değerlendirildi" },
  { id: "commission", label: "Komisyon incelemesi", state: "upcoming", note: "Makine denetimi tamamlanmadan başlamaz" },
  { id: "active-internship", label: "Aktif staj", state: "unknown", note: "Resmi geçiş tanımı bekleniyor" },
  { id: "final", label: "Son değerlendirme", state: "unknown", note: "Resmi geçiş tanımı bekleniyor" },
];

export type DocState = "accepted" | "attention" | "pending" | "missing" | "unknown";

export interface DocumentCard {
  id: string;
  name: string;
  shortName: string;
  state: DocState;
  revision: string | null;
  lastAction: string;
  /** Bu belge icin su an gecerli, gercekten yapilabilir eylem. */
  action: string | null;
  /** Kural kaynagi dogrulanmis mi? EK-1 disi belgelerde kural PENDING. */
  rulesConfirmed: boolean;
}

export const STUDENT_DOCUMENTS: DocumentCard[] = [
  {
    id: "ek1",
    name: "EK-1 Staj Başvuru Formu",
    shortName: "EK-1",
    state: "attention",
    revision: "rev 2",
    lastAction: "Makine denetimi çalıştı — 1 madde FAIL, 1 madde inceleme",
    action: "Bulguları gör",
    rulesConfirmed: true,
  },
  {
    id: "ek1a",
    name: "EK-1A Formu",
    shortName: "EK-1A",
    state: "pending",
    revision: "rev 1",
    lastAction: "Yüklendi, otomatik denetim kapsamında değil",
    action: "Belgeyi aç",
    rulesConfirmed: false,
  },
  {
    id: "insurance",
    name: "Sigorta bildirim belgesi",
    shortName: "Sigorta",
    state: "missing",
    revision: null,
    lastAction: "Henüz yüklenmedi",
    action: "Yükle",
    rulesConfirmed: false,
  },
  {
    id: "transcript",
    name: "Transkript",
    shortName: "Transkript",
    state: "accepted",
    revision: "rev 1",
    lastAction: "İdari kontrol tamam",
    action: null,
    rulesConfirmed: false,
  },
];

export interface RevisionEntry {
  id: string;
  label: string;
  uploadedAt: string;
  active: boolean;
  /**
   * Bu revizyonun gercek denetiminin uzerinde kostugu sentetik MOCK fixture adi
   * (backend `MOCK_DOCUMENTS`). null ise bu revizyon icin saklanmis denetim kaydi
   * yok: baska bir revizyonun sonucu GOSTERILMEZ, sonuc UYDURULMAZ (s.7.2).
   */
  fixture: string | null;
}

export const EK1_REVISIONS: RevisionEntry[] = [
  {
    id: "rev2",
    label: "Revizyon 2",
    uploadedAt: "28.12.2026",
    active: true,
    fixture: "missing-student-no",
  },
  // rev1'in makine denetimi kaydi saklanmadi: sonucu UYDURMAK yerine "kayit yok"
  // olarak gosterilir (gosterilen revizyon ile sonuc ayni kayda ait olmali, s.7.2).
  { id: "rev1", label: "Revizyon 1", uploadedAt: "19.12.2026", active: false, fixture: null },
];

export interface ActivityEntry {
  id: string;
  at: string;
  text: string;
  kind: "upload" | "machine" | "note";
}

export const STUDENT_ACTIVITY: ActivityEntry[] = [
  { id: "a3", at: "28.12.2026 14:20", text: "EK-1 revizyon 2 yüklendi", kind: "upload" },
  { id: "a2", at: "28.12.2026 14:21", text: "Makine denetimi çalıştı (18 K maddesi)", kind: "machine" },
  { id: "a1", at: "19.12.2026 09:05", text: "EK-1 revizyon 1 yüklendi", kind: "upload" },
];

/* --- Komisyon ekrani baglami --- */

export interface ApplicationContext {
  applicationRef: string;
  studentRef: string;
  orgRef: string;
  term: string;
  activeRevision: string;
  uploadedAt: string;
}

export const COMMISSION_CONTEXT: ApplicationContext = {
  applicationRef: "BSV-2026-0147",
  studentRef: "Öğrenci #0147 (sentetik)",
  orgRef: "Örnek Teknoloji A.Ş. (sentetik)",
  term: "2026 Yaz",
  activeRevision: "Revizyon 2",
  uploadedAt: "28.12.2026",
};

/* --- Yonetici ekrani --- */

export interface AdminRow {
  id: string;
  applicationRef: string;
  term: string;
  docState: DocState;
  machineStatus: "PARTIAL" | "COMPLETE" | "NONE";
  pendingMatters: number;
  humanDecision: "Beklemede" | "Karar verildi" | "—";
}

export const ADMIN_ROWS: AdminRow[] = [
  { id: "r1", applicationRef: "BSV-2026-0147", term: "2026 Yaz", docState: "attention", machineStatus: "PARTIAL", pendingMatters: 9, humanDecision: "Beklemede" },
  { id: "r2", applicationRef: "BSV-2026-0148", term: "2026 Yaz", docState: "accepted", machineStatus: "PARTIAL", pendingMatters: 7, humanDecision: "Beklemede" },
  { id: "r3", applicationRef: "BSV-2026-0149", term: "2026 Yaz", docState: "pending", machineStatus: "NONE", pendingMatters: 25, humanDecision: "—" },
  { id: "r4", applicationRef: "BSV-2026-0150", term: "2026 Yaz", docState: "missing", machineStatus: "NONE", pendingMatters: 25, humanDecision: "—" },
  { id: "r5", applicationRef: "BSV-2026-0151", term: "2026 Bahar", docState: "accepted", machineStatus: "PARTIAL", pendingMatters: 7, humanDecision: "Karar verildi" },
];

/*
 * Yonetici grafigi. UYARI (docs/IMPLEMENTATION-STATUS.md): donem x kategori
 * raporlama SOZLESMESI henuz tanimli degil (docs/09 yok). Asagidaki seriler
 * tamamen MOCK'tur ve gercek bir metrigin yerine gecmez.
 */
export interface BarSeries {
  key: string;
  label: string;
  color: string;
}

export interface BarGroup {
  period: string;
  values: Record<string, number>;
}

export const ADMIN_SERIES: BarSeries[] = [
  { key: "decided", label: "Makine kararı verildi (K)", color: "var(--brand-ink)" },
  { key: "review", label: "İnceleme gerekli", color: "var(--sem-warning)" },
  { key: "notEvaluated", label: "Değerlendirilmedi (V/H)", color: "var(--sem-neutral)" },
];

export const ADMIN_GROUPS: BarGroup[] = [
  { period: "2026 Bahar", values: { decided: 16, review: 2, notEvaluated: 7 } },
  { period: "2026 Yaz", values: { decided: 17, review: 1, notEvaluated: 7 } },
  { period: "2026 Güz", values: { decided: 15, review: 3, notEvaluated: 7 } },
];

/*
 * Komisyon uyeleri - AVATAR GOSTERIMI ICIN SENTETIK.
 *
 * Bu projede gercek kullanici, gercek ad veya fotograf YOKTUR (AGENTS.md veri
 * siniri). Asagidakiler yalnizca iki harfli yer tutucu ve ROL etiketidir;
 * hicbiri gercek bir kisiye karsilik gelmez ve kisisel veri tasimaz.
 */
export interface CommissionMember {
  id: string;
  initials: string;
  role: string;
}

export const COMMISSION_MEMBERS: CommissionMember[] = [
  { id: "m1", initials: "K1", role: "Komisyon üyesi 1 (sentetik)" },
  { id: "m2", initials: "K2", role: "Komisyon üyesi 2 (sentetik)" },
  { id: "m3", initials: "K3", role: "Komisyon üyesi 3 (sentetik)" },
  { id: "m4", initials: "RP", role: "Raportör (sentetik)" },
];
