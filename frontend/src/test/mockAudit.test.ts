import { describe, it, expect } from "vitest";
import { MOCK_AUDIT, type RuleResultDTO } from "../mock/audit";

/*
 * MOCK audit verisinin backend manifest sekline uydugunu dogrular (RE-X01):
 * 25 aktif kural = 18 K + 4 V + 3 H, V/H NOT_EVALUATED, kanonik sirali.
 */

function byMode(mode: string, rows: readonly RuleResultDTO[]): RuleResultDTO[] {
  return rows.filter((r) => r.mode === mode);
}

describe("MOCK_AUDIT backend sozlesmesine uyar", () => {
  it("25 kural icerir", () => {
    expect(MOCK_AUDIT.results).toHaveLength(25);
  });

  it("18 K / 4 V / 3 H dagilimina sahiptir", () => {
    expect(byMode("K", MOCK_AUDIT.results)).toHaveLength(18);
    expect(byMode("V", MOCK_AUDIT.results)).toHaveLength(4);
    expect(byMode("H", MOCK_AUDIT.results)).toHaveLength(3);
  });

  it("V ve H kurallari NOT_EVALUATED ve null karardir", () => {
    for (const row of MOCK_AUDIT.results) {
      if (row.mode === "V" || row.mode === "H") {
        expect(row.disposition).toBe("NOT_EVALUATED");
        expect(row.decision).toBeNull();
      }
    }
  });

  it("DECIDED satirlar PASS veya FAIL, digerleri null karardir", () => {
    for (const row of MOCK_AUDIT.results) {
      if (row.disposition === "DECIDED") {
        expect(row.decision === "PASS" || row.decision === "FAIL").toBe(true);
      } else {
        expect(row.decision).toBeNull();
      }
    }
  });

  it("M24 (BR-EK1-024) ve M23 aktif degildir", () => {
    const codes = MOCK_AUDIT.results.map((r) => r.rule_code);
    expect(codes).not.toContain("BR-EK1-023");
    expect(codes).not.toContain("BR-EK1-024");
  });
});
