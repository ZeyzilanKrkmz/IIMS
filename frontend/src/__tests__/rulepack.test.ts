import { describe, expect, it } from "vitest";
import { rulePackRevision } from "@/lib/rulepack";
import { RULE_PACK_VERSION } from "@/mock/audit";

describe("rulePackRevision", () => {
  it("surum kimliginin ICINDEKI tarihi okur", () => {
    expect(rulePackRevision("S1-2026-10-17-v1")).toBe("17.10.2026");
  });

  it("projenin gercek kural paketi surumunde calisir", () => {
    // Antet kutusu bu degeri gosterir; surum bicimi degisirse burasi kirilir.
    expect(rulePackRevision(RULE_PACK_VERSION)).not.toBeNull();
  });

  it("tarih icermeyen surumde UYDURMAZ, null doner", () => {
    expect(rulePackRevision("S1-v1")).toBeNull();
    expect(rulePackRevision("")).toBeNull();
  });

  it("takvim disi degerleri tarih saymaz", () => {
    expect(rulePackRevision("S1-2026-13-17-v1")).toBeNull();
    expect(rulePackRevision("S1-2026-10-40-v1")).toBeNull();
  });
});
