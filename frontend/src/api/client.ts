/*
 * Audit API client (docs/03 section 5: REST + TanStack Query, server source of truth).
 *
 * DURUM: Backend audit API auth'suz ve dev-only; gercek upload/extraction yok.
 * Bu yuzden varsayilan olarak MOCK veri kullanilir (IS_MOCK=true) ve UI bunu
 * acikca "DEMO" olarak gosterir. VITE_USE_REAL_API=1 ile gercek endpoint denenir;
 * TypeScript tipi runtime auth/validation yerine GECMEZ (docs/03 section 5).
 */
import { MOCK_AUDIT, type AuditResultsResponse } from "../mock/audit";

export const IS_MOCK = import.meta.env.VITE_USE_REAL_API !== "1";

/** Gercek sunucudan geldigi izlenimini vermeden kisa bir gecikme (demo). */
function delay<T>(value: T, ms = 350): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

export async function fetchAuditResults(runId: string): Promise<AuditResultsResponse> {
  if (IS_MOCK) {
    return delay({ ...MOCK_AUDIT, run_id: runId });
  }
  const res = await fetch(`/api/v1/audits/${encodeURIComponent(runId)}/results`);
  if (!res.ok) {
    throw new Error(`Audit sonucu alinamadi (HTTP ${res.status}).`);
  }
  return (await res.json()) as AuditResultsResponse;
}
