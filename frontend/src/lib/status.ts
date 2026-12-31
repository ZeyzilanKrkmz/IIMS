/*
 * Durum -> semantik eslemesi. docs/DESIGN.md s.4.1 ve s.8: durum HER ZAMAN
 * renk + metin + ikon ile sunulur; renk tek gosterge degildir.
 *
 * Kritik ayrim (AGENTS.md invariant): DECIDED PASS/FAIL disinda binary karar
 * YOKTUR. NEEDS_REVIEW / ERROR / NOT_APPLICABLE / NOT_EVALUATED null karardir
 * ve asla PASS/FAIL gibi sunulmaz.
 */
import type { Disposition, Decision } from "@/types/audit";
import type { DocState } from "@/mock/workflow";

export type Tone = "success" | "error" | "warning" | "info" | "neutral";

export interface StatusView {
  tone: Tone;
  /** Kisa etiket metni (renkten bagimsiz anlam tasir). */
  label: string;
  /** Metinsel ikon isareti; dekoratif degil, aria-hidden ile sunulur. */
  glyph: string;
}

/** Bir kural satirinin disposition+decision ciftini gorsel duruma cevirir. */
export function ruleStatus(disposition: Disposition, decision: Decision | null): StatusView {
  if (disposition === "DECIDED") {
    if (decision === "PASS") return { tone: "success", label: "Uygun", glyph: "✓" };
    if (decision === "FAIL") return { tone: "error", label: "Uygun değil", glyph: "✕" };
    // DECIDED + null karar sozlesme ihlalidir; sessizce PASS'e cevrilmez.
    return { tone: "neutral", label: "Tanımsız", glyph: "?" };
  }
  switch (disposition) {
    case "NEEDS_REVIEW":
      return { tone: "warning", label: "İnceleme gerekli", glyph: "!" };
    case "ERROR":
      return { tone: "error", label: "Hata", glyph: "⚠" };
    case "NOT_APPLICABLE":
      return { tone: "neutral", label: "Kapsam dışı", glyph: "–" };
    case "NOT_EVALUATED":
      return { tone: "neutral", label: "Değerlendirilmedi", glyph: "○" };
    default:
      return { tone: "neutral", label: "Bilinmiyor", glyph: "?" };
  }
}

export function docStatus(state: DocState): StatusView {
  switch (state) {
    case "accepted":
      return { tone: "success", label: "Kabul edildi", glyph: "✓" };
    case "attention":
      return { tone: "warning", label: "Düzeltme gerekli", glyph: "!" };
    case "pending":
      return { tone: "info", label: "Beklemede", glyph: "•" };
    case "missing":
      return { tone: "error", label: "Eksik", glyph: "✕" };
    default:
      return { tone: "neutral", label: "Bilinmiyor", glyph: "?" };
  }
}

/*
 * Workflow basvuru durumu (backend `ApplicationStatus`) -> gorsel durum.
 *
 * Etiket, SUNUCUNUN bildirdigi ham durumun okunabilir TR karsiligidir; resmi
 * gecis tanimi (kim/hangi kosulda ilerletir) docs/00 s.3'te hala PROPOSED
 * oldugu icin bu bir SUREC IDDIASI degildir, yalnizca mevcut durumun etiketidir.
 * Bilinmeyen bir deger geldiginde ham kod gosterilir (uydurma etiket yok).
 */
export function applicationStatus(status: string): StatusView {
  switch (status) {
    case "DRAFT":
      return { tone: "neutral", label: "Taslak", glyph: "•" };
    case "SUBMITTED":
      return { tone: "info", label: "Komisyona iletildi", glyph: "→" };
    case "VALIDATING":
      return { tone: "info", label: "Koordinatör doğrulamasında", glyph: "⟳" };
    case "REVIEW_PENDING":
      return { tone: "warning", label: "Komisyon incelemesinde", glyph: "!" };
    case "REVISION_REQUIRED":
      return { tone: "warning", label: "Revizyon isteniyor", glyph: "↩" };
    case "APPROVED":
      return { tone: "success", label: "Onaylandı", glyph: "✓" };
    case "REJECTED":
      return { tone: "error", label: "Reddedildi", glyph: "✕" };
    default:
      // ADMIN_PENDING/ACTIVE/.. ve beklenmeyen degerler: ham kodu goster.
      return { tone: "neutral", label: status, glyph: "?" };
  }
}

/** Mod etiketi: K deterministik, V gorsel model, H gorsel + yapi. */
export function modeLabel(mode: "K" | "V" | "H"): string {
  if (mode === "K") return "K — deterministik";
  if (mode === "V") return "V — görsel model";
  return "H — görsel + yapı";
}

