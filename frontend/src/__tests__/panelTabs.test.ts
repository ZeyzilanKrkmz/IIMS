import { describe, expect, it } from "vitest";
import { PANEL_TABS, resolveTab, tabsFor } from "@/lib/panelTabs";

describe("Panel sekmeleri", () => {
  it("uc panelin de sekmesi vardir", () => {
    expect(Object.keys(PANEL_TABS).sort()).toEqual(["/admin", "/commission", "/student"]);
    for (const tabs of Object.values(PANEL_TABS)) expect(tabs.length).toBeGreaterThan(1);
  });

  it("bir panel icinde slug'lar benzersizdir", () => {
    for (const [base, tabs] of Object.entries(PANEL_TABS)) {
      const slugs = tabs.map((t) => t.slug);
      expect(new Set(slugs).size, `${base} icinde tekrar eden slug`).toBe(slugs.length);
    }
  });

  it("slug'lar adres icin guvenlidir (kucuk harf, ASCII, tire)", () => {
    for (const tabs of Object.values(PANEL_TABS)) {
      for (const t of tabs) expect(t.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("bilinmeyen ya da eksik sekme ILK sekmeye duser, uydurmaz", () => {
    expect(resolveTab("/student", undefined)).toBe("ozet");
    expect(resolveTab("/student", "yok-boyle-bir-sey")).toBe("ozet");
    expect(resolveTab("/student", "belgeler")).toBe("belgeler");
  });

  it("tanimsiz durak icin bos dizi doner, patlamaz", () => {
    expect(tabsFor("/yok")).toEqual([]);
    expect(resolveTab("/yok", "x")).toBe("");
  });
});
