import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppShell } from "@/components/AppShell";
import { ROLE_STORAGE_KEY, RoleSessionProvider } from "@/lib/roleSession";
import { PANEL_TABS } from "@/lib/panelTabs";

/*
 * Sekme bagini ADIYLA ararken basa sabitlemek sart: duraklarin ekran okuyucu
 * metinleri de ayni kelimeleri tasiyor ("Yönetici — Özet ve tablolar" icinde
 * "Özet" geciyor) ve gevsek bir desen iki bagi birden yakaliyor.
 */
function tabLink(label: string) {
  return screen.getByRole("link", { name: new RegExp(`^${label} —`) });
}

function queryTabLink(label: string) {
  return screen.queryByRole("link", { name: new RegExp(`^${label} —`) });
}

/*
 * Kabuk artik yalnizca secilen rolun durağini listeler (rol kapisi). Bu testler
 * sekmeleri sinar, rol kapisini degil: rol, yolun ilk parcasindan (/student ->
 * student) turetilir ve oturuma yazilir; boylece her test kendi panelinin kabugunu gorur.
 */
function shell(path: string) {
  window.sessionStorage.setItem(ROLE_STORAGE_KEY, path.split("/")[1] ?? "");
  return render(
    <RoleSessionProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="*" element={<AppShell>içerik</AppShell>} />
        </Routes>
      </MemoryRouter>
    </RoleSessionProvider>,
  );
}

describe("Panel sekmeleri — kabuk", () => {
  it("etkin duragin sekmelerini rayda listeler", () => {
    shell("/student/rota");
    for (const t of PANEL_TABS["/student"]) {
      expect(tabLink(t.label)).toBeInTheDocument();
    }
  });

  it("YALNIZCA etkin duragin sekmeleri listelenir", () => {
    shell("/student/rota");
    // Komisyonun sekmeleri ogrenci goruumunde durmaz: ray bir gezinme,
    // icindekiler tablosu degil.
    expect(queryTabLink("Kapsam")).toBeNull();
    expect(queryTabLink("Kırılım")).toBeNull();
  });

  it("etkin sekme aria-current=page bildirir", () => {
    shell("/admin/basvurular");
    expect(tabLink("Başvurular")).toHaveAttribute("aria-current", "page");
    expect(tabLink("Kırılım")).not.toHaveAttribute("aria-current");
  });

  it("sekme bagi dogru adrese gider", () => {
    shell("/commission/maddeler");
    expect(tabLink("Karar")).toHaveAttribute("href", "/commission/karar");
  });

  it("parcasiz adreste ILK sekme etkindir", () => {
    shell("/student");
    expect(tabLink("Özet")).toHaveAttribute("aria-current", "page");
  });

  it("sekme notu ekran okuyucuya gider: etiket tek basina kalmaz", () => {
    shell("/student/ozet");
    expect(tabLink("Belgeler").textContent).toMatch(
      /belgelerim ve sigorta bildirimi/i,
    );
  });

  it("ray daraltilinca sekmeler KAYBOLMAZ, yatay seride duser", async () => {
    const user = userEvent.setup();
    shell("/student/ozet");
    await user.click(screen.getByRole("button", { name: /daralt/i }));

    // Ray listesi gitti ama sekmeler hala secilebilir durumda.
    const serit = screen.getByRole("navigation", {
      name: /Öğrenci bölümleri/i,
    });
    expect(serit).toBeInTheDocument();
    for (const t of PANEL_TABS["/student"]) {
      expect(tabLink(t.label)).toBeInTheDocument();
    }
  });
});
