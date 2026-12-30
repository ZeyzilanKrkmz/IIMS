/*
 * DEMO/MOCK audit verisi. Gercek belge, ogrenci, kurum veya komisyon karari
 * DEGILDIR. 25 aktif EK-1 maddesi (18 K / 4 V / 3 H); V/H su an NOT_EVALUATED.
 * Sekil backend DTO ile birebir ayni (bkz. src/types/audit.ts). Turkce safe
 * aciklamalar backend reasons.py katalogundan alinmistir.
 */
import type {
  AuditResultsResponse,
  Decision,
  Disposition,
  RuleMeta,
  RuleMode,
  RuleResultDTO,
} from "@/types/audit";

export const RULE_PACK_VERSION = "S1-2026-10-17-v1";
export const REASON_VERSION = "ek1-reasons-v4";

// Kanonik sira ve modlar = backend manifest.py ACTIVE_RULES.
export const RULE_META: RuleMeta[] = [
  { rule_code: "BR-EK1-000", matter_no: 0, mode: "V", title: "Belge yönlendirme / şablon uyumu", page: 1 },
  { rule_code: "BR-EK1-001", matter_no: 1, mode: "K", title: "Öğrenci numarası", page: 1 },
  { rule_code: "BR-EK1-002", matter_no: 2, mode: "K", title: "Öğrenci adı ve soyadı", page: 1 },
  { rule_code: "BR-EK1-003", matter_no: 3, mode: "K", title: "Kimlik numarası", page: 1 },
  { rule_code: "BR-EK1-004", matter_no: 4, mode: "K", title: "Öğrenci e-posta ve cep telefonu", page: 1 },
  { rule_code: "BR-EK1-005", matter_no: 5, mode: "K", title: "Firma adı", page: 1 },
  { rule_code: "BR-EK1-006", matter_no: 6, mode: "K", title: "Faaliyet alanı", page: 1 },
  { rule_code: "BR-EK1-007", matter_no: 7, mode: "K", title: "Firma telefonu", page: 1 },
  { rule_code: "BR-EK1-008", matter_no: 8, mode: "K", title: "Firma e-posta", page: 1 },
  { rule_code: "BR-EK1-009", matter_no: 9, mode: "V", title: "Çalışan sayısı", page: 2 },
  { rule_code: "BR-EK1-010", matter_no: 10, mode: "V", title: "Mühendis sayısı", page: 2 },
  { rule_code: "BR-EK1-011", matter_no: 11, mode: "K", title: "Yurt dışı stajı (E/H)", page: 2 },
  { rule_code: "BR-EK1-012", matter_no: 12, mode: "K", title: "Staj tarih sırası", page: 2 },
  { rule_code: "BR-EK1-013", matter_no: 13, mode: "K", title: "Cumartesi çalışma (E/H)", page: 2 },
  { rule_code: "BR-EK1-014", matter_no: 14, mode: "K", title: "Ücret (E/H)", page: 2 },
  { rule_code: "BR-EK1-015", matter_no: 15, mode: "K", title: "Yetkili adı ve soyadı", page: 2 },
  { rule_code: "BR-EK1-016", matter_no: 16, mode: "K", title: "Yetkili görev unvanı", page: 2 },
  { rule_code: "BR-EK1-017", matter_no: 17, mode: "K", title: "Yetkili e-posta", page: 2 },
  { rule_code: "BR-EK1-018", matter_no: 18, mode: "K", title: "Yetkili telefonu", page: 2 },
  { rule_code: "BR-EK1-019", matter_no: 19, mode: "H", title: "Firma kaşesi", page: 2 },
  { rule_code: "BR-EK1-020", matter_no: 20, mode: "H", title: "Yetkili imzası", page: 2 },
  { rule_code: "BR-EK1-021", matter_no: 21, mode: "K", title: "Yükleme süresi (takvim)", page: 1 },
  { rule_code: "BR-EK1-022", matter_no: 22, mode: "H", title: "Öğrenci imzası", page: 1 },
  { rule_code: "BR-EK1-025", matter_no: 25, mode: "V", title: "Şablon başlık bloğu", page: 1 },
  { rule_code: "BR-EK1-026", matter_no: 26, mode: "K", title: "İş günü uygunluğu", page: 2 },
];

const SAFE: Record<string, string> = {
  RULE_SATISFIED: "Madde koşulları karşılandı.",
  STUDENT_EMAIL_FORMAT: "Öğrenci e-postası geçerli biçimde değil.",
  ORG_EMAIL_STAMP_EXCEPTION: "Firma e-postası kaşe üzerinden karşılandı.",
  EXTENSION_NO_ORG_PHONE: "Dahili numara var ama yazılı firma telefonu yok.",
  NOT_RUN_GATE: "Kural açık yürütme kapısı nedeniyle çalışmadı.",
};

type Row = {
  decision?: Decision;
  disposition: Disposition;
  reason_code: string;
  evidence?: boolean;
};

// K maddeleri icin temsili sonuclar. Cogunlugu PASS; durum cesitliligi icin
// birkac FAIL/NEEDS_REVIEW. V/H maddeleri NOT_EVALUATED olarak atanir.
const K_OUTCOMES: Record<string, Row> = {
  "BR-EK1-001": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-002": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-003": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-004": { decision: "FAIL", disposition: "DECIDED", reason_code: "STUDENT_EMAIL_FORMAT", evidence: true },
  "BR-EK1-005": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-006": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-007": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-008": { decision: "PASS", disposition: "DECIDED", reason_code: "ORG_EMAIL_STAMP_EXCEPTION", evidence: true },
  "BR-EK1-011": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-012": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-013": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-014": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-015": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-016": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-017": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-018": { disposition: "NEEDS_REVIEW", reason_code: "EXTENSION_NO_ORG_PHONE", evidence: true },
  "BR-EK1-021": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
  "BR-EK1-026": { decision: "PASS", disposition: "DECIDED", reason_code: "RULE_SATISFIED", evidence: true },
};

function buildRow(meta: RuleMeta): RuleResultDTO {
  const base = {
    rule_code: meta.rule_code,
    mode: meta.mode as RuleMode,
    reason_version: REASON_VERSION,
    evidence_ref_ids: [] as string[],
  };
  if (meta.mode === "K") {
    const o = K_OUTCOMES[meta.rule_code];
    return {
      ...base,
      disposition: o.disposition,
      decision: o.decision ?? null,
      reason_code: o.reason_code,
      safe_explanation: SAFE[o.reason_code] ?? "Madde için ek inceleme gerekli.",
      evidence_ref_ids: o.evidence ? [`ev:${meta.rule_code}:p${meta.page}`] : [],
    };
  }
  // V ve H: gorsel motor yok -> NOT_EVALUATED, null karar, kanit yok.
  return {
    ...base,
    disposition: "NOT_EVALUATED",
    decision: null,
    reason_code: "NOT_RUN_GATE",
    safe_explanation: SAFE.NOT_RUN_GATE,
    evidence_ref_ids: [],
  };
}

export const MOCK_LEDGER: AuditResultsResponse = {
  run_id: "run_demo_0001",
  status: "PARTIAL", // V/H NOT_EVALUATED oldugu icin asla COMPLETE degil
  rule_pack_version: RULE_PACK_VERSION,
  results: RULE_META.map(buildRow),
};

export interface LedgerSummary {
  total: number;
  pass: number;
  fail: number;
  review: number;
  notEvaluated: number;
  evaluatedK: number;
}

export function summarize(res: AuditResultsResponse): LedgerSummary {
  let pass = 0;
  let fail = 0;
  let review = 0;
  let notEvaluated = 0;
  for (const r of res.results) {
    if (r.disposition === "NOT_EVALUATED") notEvaluated += 1;
    else if (r.disposition === "NEEDS_REVIEW") review += 1;
    else if (r.decision === "PASS") pass += 1;
    else if (r.decision === "FAIL") fail += 1;
  }
  return {
    total: res.results.length,
    pass,
    fail,
    review,
    notEvaluated,
    evaluatedK: pass + fail + review,
  };
}

export function metaFor(ruleCode: string): RuleMeta | undefined {
  return RULE_META.find((m) => m.rule_code === ruleCode);
}
