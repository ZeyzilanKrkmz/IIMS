/*
 * MOCK audit verisi - KOMISYON ekrani icin.
 *
 * Bu veri, backend audit API sozlesmesini BIREBIR yansitir:
 *   GET /api/v1/audits/{run_id}/results  ->  AuditResultsResponse
 *   (bkz. backend/app/api/v1/audits.py)
 *
 * TAMAMEN SENTETIK / MOCK'tur. Gercek ogrenci, kurum, PDF, imza veya komisyon
 * karari ICERMEZ (AGENTS.md invariants + DESIGN 12). Rule kodlari ve sira,
 * backend manifest.py'daki 25 aktif kuralla ayni (18 K + 4 V + 3 H).
 */

// --- API sozlesmesi tipleri (backend DTO ile ayni alanlar) ---

export type RuleMode = "K" | "V" | "H";

/** backend Disposition (StrEnum). */
export type Disposition =
  | "DECIDED"
  | "NEEDS_REVIEW"
  | "ERROR"
  | "NOT_APPLICABLE"
  | "NOT_EVALUATED";

/** backend Decision (StrEnum) - null = baglayici ikili karar yok. */
export type Decision = "PASS" | "FAIL" | null;

export interface RuleResultDTO {
  rule_code: string;
  mode: RuleMode;
  disposition: Disposition;
  decision: Decision;
  reason_code: string;
  reason_version: string;
  safe_explanation: string | null;
  evidence_ref_ids: string[];
}

export interface AuditResultsResponse {
  run_id: string;
  status: string;
  rule_pack_version: string;
  results: RuleResultDTO[];
}

// Belge revizyonlari (DESIGN 8 VersionStack): aktif + gecmis surum, tarih,
// iliskili audit run. Guncel surum acik. Tamamen MOCK; secilen revizyon ile
// gosterilen kural sonucu AYNI kayda aittir (DESIGN 7.2 invariant: her revizyonun
// kendi run_id'si vardir).
export interface DocRevision {
  /** Iliskili audit run id (gosterilen sonuc bu kayda aittir). */
  readonly runId: string;
  readonly label: string;
  readonly uploadedAt: string;
  readonly active: boolean;
}

export const MOCK_REVISIONS: readonly DocRevision[] = [
  { runId: "mock-run-0001", label: "r1", uploadedAt: "28 Aralık 2026", active: true },
  { runId: "mock-run-0000", label: "r0", uploadedAt: "20 Aralık 2026", active: false },
];

// Komisyon ekraninda madde adini okunur gostermek icin (yalnizca gorunum).
export const RULE_TITLES: Record<string, string> = {
  "BR-EK1-000": "Form şablonu / rota",
  "BR-EK1-001": "Öğrenci numarası",
  "BR-EK1-002": "Öğrenci adı soyadı",
  "BR-EK1-003": "Kimlik bilgisi",
  "BR-EK1-004": "Öğrenci iletişim",
  "BR-EK1-005": "Kurum adı",
  "BR-EK1-006": "Kurum faaliyet alanı",
  "BR-EK1-007": "Kurum telefonu",
  "BR-EK1-008": "Kurum e-postası",
  "BR-EK1-009": "Çalışan sayısı",
  "BR-EK1-010": "Mühendis sayısı",
  "BR-EK1-011": "Yabancı dil / yurt dışı",
  "BR-EK1-012": "Tarih sırası",
  "BR-EK1-013": "Cumartesi politikası",
  "BR-EK1-014": "Ücret durumu",
  "BR-EK1-015": "Sorumlu adı",
  "BR-EK1-016": "Sorumlu unvanı",
  "BR-EK1-017": "Sorumlu e-postası",
  "BR-EK1-018": "Sorumlu telefonu",
  "BR-EK1-019": "Kurum kaşesi",
  "BR-EK1-020": "Sorumlu imzası",
  "BR-EK1-021": "Yükleme son tarihi",
  "BR-EK1-022": "Öğrenci imzası",
  "BR-EK1-025": "Şablon başlığı",
  "BR-EK1-026": "İş günü uygunluğu",
};

/**
 * Ornek bir MOCK run: cogu K kurali PASS, biri FAIL (tarih sirasi), biri
 * NEEDS_REVIEW; V/H kurallari backend'de henuz NOT_EVALUATED (gercek durum).
 */
export const MOCK_AUDIT: AuditResultsResponse = {
  run_id: "mock-run-0001",
  status: "PARTIAL",
  rule_pack_version: "S1-2026-10-17-v1",
  results: [
    r("BR-EK1-000", "V", "NOT_EVALUATED", null, "V_MODE_PENDING", []),
    rPass("BR-EK1-001", "K"),
    rPass("BR-EK1-002", "K"),
    rPass("BR-EK1-003", "K"),
    rPass("BR-EK1-004", "K"),
    rPass("BR-EK1-005", "K"),
    rPass("BR-EK1-006", "K"),
    rPass("BR-EK1-007", "K"),
    rPass("BR-EK1-008", "K"),
    r("BR-EK1-009", "V", "NOT_EVALUATED", null, "V_MODE_PENDING", []),
    r("BR-EK1-010", "V", "NOT_EVALUATED", null, "V_MODE_PENDING", []),
    rPass("BR-EK1-011", "K"),
    rFail(
      "BR-EK1-012",
      "Bitiş tarihi başlangıç tarihinden önce görünüyor.",
      ["ev-date-start", "ev-date-end"],
    ),
    rPass("BR-EK1-013", "K"),
    rPass("BR-EK1-014", "K"),
    rPass("BR-EK1-015", "K"),
    rReview(
      "BR-EK1-016",
      "Sorumlu unvanı tanınan listede yok; insan incelemesi gerekli.",
    ),
    rPass("BR-EK1-017", "K"),
    rPass("BR-EK1-018", "K"),
    r("BR-EK1-019", "H", "NOT_EVALUATED", null, "H_MODE_PENDING", []),
    r("BR-EK1-020", "H", "NOT_EVALUATED", null, "H_MODE_PENDING", []),
    rPass("BR-EK1-021", "K"),
    r("BR-EK1-022", "H", "NOT_EVALUATED", null, "H_MODE_PENDING", []),
    r("BR-EK1-025", "V", "NOT_EVALUATED", null, "V_MODE_PENDING", []),
    rPass("BR-EK1-026", "K"),
  ],
};

function r(
  code: string,
  mode: RuleMode,
  disposition: Disposition,
  decision: Decision,
  reason: string,
  evidence: string[],
  explanation: string | null = null,
): RuleResultDTO {
  return {
    rule_code: code,
    mode,
    disposition,
    decision,
    reason_code: reason,
    reason_version: "v1",
    safe_explanation: explanation,
    evidence_ref_ids: evidence,
  };
}

function rPass(code: string, mode: RuleMode): RuleResultDTO {
  return r(code, mode, "DECIDED", "PASS", "RULE_SATISFIED", [`ev-${code}`]);
}

function rFail(code: string, explanation: string, evidence: string[]): RuleResultDTO {
  return r(code, "K", "DECIDED", "FAIL", "RULE_VIOLATED", evidence, explanation);
}

function rReview(code: string, explanation: string): RuleResultDTO {
  return r(code, "K", "NEEDS_REVIEW", null, "AMBIGUOUS", [], explanation);
}
