import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, askAssistant } from "@/lib/api";

const ANSWER = {
  answer: "a",
  sources: [{ id: "m1", label: "S1 v1, madde 1" }],
  refused: false,
  refusal_reason: null,
  disclaimer: "d",
  generator: "MOCK_EXTRACTIVE",
  corpus: "c",
};

afterEach(() => vi.unstubAllGlobals());

describe("askAssistant", () => {
  it("soruyu DEMO kimlik başlığıyla POST eder ve cevabı döndürür", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(ANSWER), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(askAssistant("Telefon nasıl yazılır?")).resolves.toEqual(ANSWER);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/v1/assistant/query");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["X-Demo-Actor"]).toBe("demo-student:STUDENT");
    expect(JSON.parse(init.body as string)).toEqual({ question: "Telefon nasıl yazılır?" });
  });

  it("503 corpus_unavailable hatasında reason_code korunur", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ detail: { reason_code: "corpus_unavailable" } }), {
            status: 503,
          }),
      ),
    );
    await expect(askAssistant("x")).rejects.toMatchObject({
      name: "ApiError",
      status: 503,
      reasonCode: "corpus_unavailable",
    });
    await expect(askAssistant("x")).rejects.toBeInstanceOf(ApiError);
  });
});
