/*
 * Backend audit API istemcisi (docs/03 s.10).
 *
 * Taban adres varsayilan olarak bostur: Vite dev proxy `/api` isteklerini
 * backend'e tasir (ayni kaynak, CORS yok). `VITE_API_BASE_URL` ile mutlak bir
 * adres verilebilir. DURUSTLUK: ag/sunucu hatasinda SAHTE veri donmez; cagiran
 * acik bir hata durumu gosterir.
 */
import type { AssistantAnswer } from "@/types/assistant";
import type { AuditResultsResponse, AuditRunHeader } from "@/types/audit";

const BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

/** Bir API cagrisinin basarisiz oldugunu tasir; backend reason_code'u korunur. */
export class ApiError extends Error {
  readonly status: number;
  readonly reasonCode: string | null;

  constructor(status: number, reasonCode: string | null, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.reasonCode = reasonCode;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    // Ag seviyesinde ulasilamadi (sunucu kapali, DNS, CORS). Sahte sonuc uretmeyiz.
    throw new ApiError(0, "NETWORK", "Sunucuya bağlanılamadı.");
  }
  if (!response.ok) {
    let reasonCode: string | null = null;
    try {
      const body = (await response.json()) as { detail?: { reason_code?: string } };
      reasonCode = body?.detail?.reason_code ?? null;
    } catch {
      // Govde JSON degil; reason_code yok.
    }
    throw new ApiError(response.status, reasonCode, `İstek başarısız (HTTP ${response.status}).`);
  }
  return (await response.json()) as T;
}

/** Bir sentetik MOCK fixture icin denetim calistir (idempotent: ayni request_key tekrar). */
export function createAudit(requestKey: string, fixture: string): Promise<AuditRunHeader> {
  return request<AuditRunHeader>("/api/v1/audits", {
    method: "POST",
    body: JSON.stringify({ request_key: requestKey, fixture }),
  });
}

/** Bir calistirmanin tam ledger'ini kanonik madde sirasinda getir. */
export function getAuditResults(runId: string): Promise<AuditResultsResponse> {
  return request<AuditResultsResponse>(`/api/v1/audits/${encodeURIComponent(runId)}/results`);
}

/*
 * Workflow (basvuru yasam dongusu) komut ucu. DEV-ONLY kimlik: gercek login yok;
 * kimlik duz bir DEMO header ile tasinir (backend DemoActorProvider). Prod'da
 * acilmamalidir (Q-02 bekliyor). Sentetik; gercek PII yok.
 */
const DEMO_STUDENT_HEADER: Record<string, string> = { "X-Demo-Actor": "demo-student:STUDENT" };

/** Basvuru aggregate durumu (backend ApplicationResponse'un kullanilan alt kumesi). */
export interface ApplicationState {
  application_id: string;
  owner_id: string;
  status: string;
  version: number;
  internship_type: string | null;
  organization_name: string | null;
  submitted_at: string | null;
}

export interface CreateApplicationBody {
  idempotency_key: string;
  application_id: string;
  internship_type?: string;
  organization_name?: string;
}

/** DRAFT basvuru olustur (idempotent: ayni idempotency_key mevcut sonucu doner). */
export function createApplication(body: CreateApplicationBody): Promise<ApplicationState> {
  return request<ApplicationState>("/api/v1/applications", {
    method: "POST",
    headers: DEMO_STUDENT_HEADER,
    body: JSON.stringify(body),
  });
}

/**
 * Sahip-okuma: bu aktorun kendi basvurusunu getir (GET /applications/{id}).
 *
 * SAFE DENIAL (backend): eksik/sahipsiz basvuru - ve okuma izni olmayan rol - hepsi
 * 403 doner, 404 DEGIL. Yani bir 403, basvurunun var olup olmadigini ele vermez;
 * cagiran katman bunu "durum yok" olarak yorumlar (bkz. useApplicationState).
 */
export function getApplication(applicationId: string): Promise<ApplicationState> {
  return request<ApplicationState>(`/api/v1/applications/${encodeURIComponent(applicationId)}`, {
    headers: DEMO_STUDENT_HEADER,
  });
}

/** DRAFT -> SUBMITTED (sahip). expectedVersion es-zamanli degisime karsi CAS'tir. */
export function submitApplication(
  applicationId: string,
  expectedVersion: number,
  idempotencyKey: string,
): Promise<ApplicationState> {
  return request<ApplicationState>(
    `/api/v1/applications/${encodeURIComponent(applicationId)}/submit`,
    {
      method: "POST",
      headers: DEMO_STUDENT_HEADER,
      body: JSON.stringify({ idempotency_key: idempotencyKey, expected_version: expectedVersion }),
    },
  );
}

/*
 * SSS asistani (ADR-0007). Bilgilendirme amaclidir: cevap resmi karar degildir, kaynak
 * gosterir ve bulamazsa reddeder. DEMO kimlik header'i kullanilir (Q-02 bekliyor).
 * Hatada SAHTE cevap donmez; cagiran katman ApiError'dan dogru mesaji secer.
 */
export function askAssistant(question: string): Promise<AssistantAnswer> {
  return request<AssistantAnswer>("/api/v1/assistant/query", {
    method: "POST",
    headers: DEMO_STUDENT_HEADER,
    body: JSON.stringify({ question }),
  });
}
