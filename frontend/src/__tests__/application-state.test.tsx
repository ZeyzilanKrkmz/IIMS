import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ApiError, type ApplicationState } from "@/lib/api";
import { useApplicationState } from "@/lib/useApplicationState";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const SUBMITTED: ApplicationState = {
  application_id: "demo-app-bsv-2026-0147",
  owner_id: "demo-student",
  status: "SUBMITTED",
  version: 2,
  internship_type: "GÖNÜLLÜ",
  organization_name: "Örnek Teknoloji A.Ş. (sentetik)",
  submitted_at: "2026-12-31T00:00:00Z",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useApplicationState (acilista geri-okuma)", () => {
  it("403 safe-denial HATA DEGIL, 'durum yok' (null) olarak coz\u00fcl\u00fcr", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse({ detail: { reason_code: "FORBIDDEN" } }, 403))),
    );
    const { result } = renderHook(() => useApplicationState("demo-app-bsv-2026-0147"), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
    expect(result.current.isError).toBe(false);
  });

  it("basvuru varsa SUNUCU durumunu doner", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(jsonResponse(SUBMITTED))),
    );
    const { result } = renderHook(() => useApplicationState("demo-app-bsv-2026-0147"), { wrapper });

    await waitFor(() => expect(result.current.data).toBeTruthy());
    expect(result.current.data).toMatchObject({ status: "SUBMITTED", version: 2 });
  });

  it("403 DISI hata (ag) gercek hata olarak yuzeye cikar; null'a yutulmaz", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("failed to fetch"))),
    );
    const { result } = renderHook(() => useApplicationState("demo-app-bsv-2026-0147"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).reasonCode).toBe("NETWORK");
  });
});
