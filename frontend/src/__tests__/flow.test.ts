import { describe, expect, it } from "vitest";
import { AUDIT_BRANCH, FLOW_EDGES, FLOW_NODES, UNWIRED, flowNode } from "@/lib/flow";
import { applicationStatus } from "@/lib/status";

describe("Acilis sahnesi surec hatti", () => {
  it("her kenarin iki ucu da tanimli bir dugumdur", () => {
    const ids = new Set(FLOW_NODES.map((n) => n.id));
    for (const e of FLOW_EDGES) {
      expect(ids.has(e.from)).toBe(true);
      expect(ids.has(e.to)).toBe(true);
    }
  });

  it("backend gecis tablosundaki ana zinciri tasir", () => {
    // transitions.py: SUBMIT / START_VALIDATION / FINALIZE_VALIDATION
    const zincir = FLOW_EDGES.filter((e) =>
      ["SUBMIT", "START_VALIDATION", "FINALIZE_VALIDATION"].includes(e.command),
    ).map((e) => `${e.from}->${e.to}`);
    expect(zincir).toEqual([
      "DRAFT->SUBMITTED",
      "SUBMITTED->VALIDATING",
      "VALIDATING->REVIEW_PENDING",
    ]);
  });

  it("karar YALNIZCA REVIEW_PENDING'den cikar ve uc sonucu vardir", () => {
    const karar = FLOW_EDGES.filter((e) =>
      ["APPROVE", "REJECT", "REQUEST_REVISION"].includes(e.command),
    );
    expect(karar).toHaveLength(3);
    expect(karar.every((e) => e.from === "REVIEW_PENDING")).toBe(true);
    expect(new Set(karar.map((e) => e.to))).toEqual(
      new Set(["APPROVED", "REJECTED", "REVISION_REQUIRED"]),
    );
  });

  it("makine denetimi bir GECIS degildir: kenar listesinde yoktur", () => {
    // Makine sonucu komisyon kararinin yerine gecmez (AGENTS.md).
    const ids = FLOW_EDGES.flatMap((e) => [e.from, e.to]);
    expect(ids).not.toContain("AUDIT");
    expect(AUDIT_BRANCH.note).toMatch(/karar değil/i);
  });

  it("etiketler lib/status.ts ile AYNIDIR: ikinci bir sozluk yok", () => {
    for (const n of FLOW_NODES) {
      expect(n.label).toBe(applicationStatus(n.id).label);
    }
  });

  it("bagli olmayan durumlar ana semaya sizmaz", () => {
    const ids = new Set<string>(FLOW_NODES.map((n) => n.id));
    for (const u of UNWIRED) expect(ids.has(u)).toBe(false);
  });

  it("flowNode bilinmeyen dugumde sessizce bos donmez", () => {
    expect(() => flowNode("YOK" as never)).toThrow();
  });
});
