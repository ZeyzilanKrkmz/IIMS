import { describe, expect, it } from "vitest";
import { MOCK_LEDGER, RULE_META, summarize } from "@/mock/audit";
import { ruleStatus } from "@/lib/status";

/**
 * Mock verinin backend sozlesmesini bozmadigini dogrular.
 * Bunlar kozmetik degil, AGENTS.md invariantlaridir.
 */
describe("EK-1 ledger sözleşmesi", () => {
  it("25 aktif madde içerir", () => {
    expect(MOCK_LEDGER.results).toHaveLength(25);
    expect(RULE_META).toHaveLength(25);
  });

  it("mod dağılımı 18 K / 4 V / 3 H", () => {
    const counts = { K: 0, V: 0, H: 0 };
    for (const r of MOCK_LEDGER.results) counts[r.mode] += 1;
    expect(counts).toEqual({ K: 18, V: 4, H: 3 });
  });

  it("M23 ve M24 hiçbir satırda yer almaz", () => {
    const codes = MOCK_LEDGER.results.map((r) => r.rule_code);
    expect(codes).not.toContain("BR-EK1-023");
    expect(codes).not.toContain("BR-EK1-024");
  });

  it("kanonik madde sırası korunur (0..22, 25, 26)", () => {
    const expected = [...Array(23).keys(), 25, 26];
    expect(RULE_META.map((m) => m.matter_no)).toEqual(expected);
  });

  it("binary karar YALNIZCA DECIDED iken vardır (INV-11)", () => {
    for (const r of MOCK_LEDGER.results) {
      if (r.disposition === "DECIDED") expect(r.decision).not.toBeNull();
      else expect(r.decision).toBeNull();
    }
  });

  it("V ve H maddeleri değerlendirilmedi ve kanıtsızdır", () => {
    const vh = MOCK_LEDGER.results.filter((r) => r.mode !== "K");
    expect(vh).toHaveLength(7);
    for (const r of vh) {
      expect(r.disposition).toBe("NOT_EVALUATED");
      expect(r.decision).toBeNull();
      expect(r.evidence_ref_ids).toHaveLength(0);
    }
  });

  it("V/H değerlendirilmediği için çalıştırma durumu PARTIAL kalır", () => {
    expect(MOCK_LEDGER.status).toBe("PARTIAL");
  });

  it("özet sayıları toplamı madde sayısına eşittir", () => {
    const s = summarize(MOCK_LEDGER);
    expect(s.pass + s.fail + s.review + s.notEvaluated).toBe(s.total);
    expect(s.notEvaluated).toBe(7);
  });
});

describe("durum eşlemesi eksik kanıtı PASS'e çevirmez", () => {
  it("NOT_EVALUATED başarı tonu almaz", () => {
    const s = ruleStatus("NOT_EVALUATED", null);
    expect(s.tone).toBe("neutral");
    expect(s.label).toBe("Değerlendirilmedi");
  });

  it("NEEDS_REVIEW uyarı tonudur, karar değildir", () => {
    const s = ruleStatus("NEEDS_REVIEW", null);
    expect(s.tone).toBe("warning");
  });

  it("yalnızca DECIDED/PASS başarı tonu alır", () => {
    expect(ruleStatus("DECIDED", "PASS").tone).toBe("success");
    expect(ruleStatus("DECIDED", "FAIL").tone).toBe("error");
  });

  it("her durumun renkten bağımsız metin etiketi vardır", () => {
    const states = ["DECIDED", "NEEDS_REVIEW", "ERROR", "NOT_APPLICABLE", "NOT_EVALUATED"] as const;
    for (const d of states) {
      const s = ruleStatus(d, d === "DECIDED" ? "PASS" : null);
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.glyph.length).toBeGreaterThan(0);
    }
  });
});
