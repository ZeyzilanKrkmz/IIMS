import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ApiError, createAudit, getAuditResults } from "@/lib/api";
import { useAuditLedger } from "@/lib/useAuditLedger";
import { MOCK_LEDGER } from "@/mock/audit";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const HEADER = {
  run_id: "run_test_0001",
  request_key: "k",
  status: "PARTIAL",
  created_at: "2026-12-31T00:00:00Z",
  rule_pack_version: MOCK_LEDGER.rule_pack_version,
  source: "MOCK",
  rule_count: MOCK_LEDGER.results.length,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("audit API istemcisi", () => {
  it("ağ hatasında SAHTE veri dönmez, ApiError(NETWORK) fırlatır", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("failed to fetch"))),
    );
    await expect(createAudit("k", "valid-ek1")).rejects.toBeInstanceOf(ApiError);
    await expect(createAudit("k", "valid-ek1")).rejects.toMatchObject({ reasonCode: "NETWORK" });
  });

  it("HTTP hatasında backend reason_code'unu korur", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse({ detail: { reason_code: "UNKNOWN_FIXTURE" } }, 404))),
    );
    await expect(createAudit("k", "nope")).rejects.toMatchObject({
      status: 404,
      reasonCode: "UNKNOWN_FIXTURE",
    });
  });

  it("başarılı yanıtı ayrıştırır", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(jsonResponse(MOCK_LEDGER))));
    const ledger = await getAuditResults("run_test_0001");
    expect(ledger.results).toHaveLength(25);
  });
});

describe("useAuditLedger", () => {
  it("fixture null ise sorgu çalışmaz (fetch çağrılmaz)", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useAuditLedger(null, "k"), { wrapper });
    // enabled:false -> veri yok, yukleme yok, ag cagrisi yok.
    expect(result.current.data).toBeUndefined();
    expect(result.current.isLoading).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fixture verilince önce denetim oluşturur, sonra ledger'ı getirir", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (init?.method === "POST" && url.endsWith("/api/v1/audits")) {
        return Promise.resolve(jsonResponse(HEADER, 201));
      }
      if (url.endsWith(`/api/v1/audits/${HEADER.run_id}/results`)) {
        return Promise.resolve(jsonResponse(MOCK_LEDGER));
      }
      return Promise.reject(new Error(`beklenmeyen istek: ${init?.method ?? "GET"} ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useAuditLedger("missing-student-no", "k"), { wrapper });
    await waitFor(() => expect(result.current.data).toBeDefined());

    expect(result.current.data?.results).toHaveLength(25);
    // Once POST (olustur) sonra GET (sonuclar): tam iki cagri, bu sirada.
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("POST");
  });
});
