import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusBadge, ruleBadge } from "../components/StatusBadge";

/*
 * StatusBadge: durum metin + ikon + renk ile sunulur (renk tek gosterge degil).
 * ruleBadge: ERROR/NEEDS_REVIEW otomatik PASS/FAIL DEGILDIR.
 */

describe("ruleBadge esleme", () => {
  it("DECIDED/PASS -> success Geçti", () => {
    expect(ruleBadge("DECIDED", "PASS")).toEqual({ tone: "success", label: "Geçti" });
  });

  it("DECIDED/FAIL -> error Kaldı", () => {
    expect(ruleBadge("DECIDED", "FAIL")).toEqual({ tone: "error", label: "Kaldı" });
  });

  it("NEEDS_REVIEW -> warning (PASS/FAIL değil)", () => {
    const b = ruleBadge("NEEDS_REVIEW", null);
    expect(b.tone).toBe("warning");
    expect(b.label).not.toMatch(/Geçti|Kaldı/);
  });

  it("NOT_EVALUATED -> neutral Değerlendirilmedi", () => {
    expect(ruleBadge("NOT_EVALUATED", null)).toEqual({
      tone: "neutral",
      label: "Değerlendirilmedi",
    });
  });
});

describe("StatusBadge render", () => {
  it("metni gösterir ve ikon aria-hidden'dir", () => {
    const { container } = render(<StatusBadge tone="success">Geçti</StatusBadge>);
    expect(screen.getByText("Geçti")).toBeInTheDocument();
    const icon = container.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });
});
