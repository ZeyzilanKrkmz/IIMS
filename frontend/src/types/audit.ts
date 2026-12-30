/*
 * Backend audit DTO'sunun birebir TypeScript yansimasi.
 * Kaynak: backend/app/api/v1/audits.py + rules/contracts.py + rules/manifest.py.
 * Bu tipler sadece sekli tanimlar; gercek deger uretmez. V/H kurallari su an
 * NOT_EVALUATED'dir (gorsel motor yok). Hicbir eksik kanit PASS'e cevrilemez.
 */

export type RuleMode = "K" | "V" | "H";

export type ObservationState = "PRESENT" | "MISSING" | "UNREADABLE" | "CONFLICT";

export type Disposition =
  | "DECIDED"
  | "NEEDS_REVIEW"
  | "ERROR"
  | "NOT_APPLICABLE"
  | "NOT_EVALUATED";

// Binary karar YALNIZCA disposition === "DECIDED" iken vardir (INV-11).
export type Decision = "PASS" | "FAIL";

export interface RuleResultDTO {
  rule_code: string;
  mode: RuleMode;
  disposition: Disposition;
  decision: Decision | null;
  reason_code: string;
  reason_version: string;
  safe_explanation: string | null;
  evidence_ref_ids: string[];
}

export type RunStatus = "PARTIAL" | "COMPLETE" | "ERROR";

export interface AuditRunHeader {
  run_id: string;
  request_key: string;
  status: RunStatus;
  created_at: string;
  rule_pack_version: string;
  source: string; // "MOCK"
  rule_count: number;
}

export interface AuditResultsResponse {
  run_id: string;
  status: RunStatus;
  rule_pack_version: string;
  results: RuleResultDTO[];
}

/** Insan okunabilir madde basligi (sadece UI; S1 resmi metni degil). */
export interface RuleMeta {
  rule_code: string;
  matter_no: number;
  mode: RuleMode;
  title: string;
  page?: number; // kanit icin temsili PDF sayfasi (mock)
}
