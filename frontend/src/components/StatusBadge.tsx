/*
 * StatusBadge (DESIGN 8 / standart 2, 8): durum HER ZAMAN metin + ikon + renk
 * ile sunulur; renk tek gosterge degildir. Semantik tonlar marka paletinden ayri.
 */
import type { ReactNode } from "react";
import type { Decision, Disposition } from "../mock/audit";

export type Tone = "success" | "error" | "warning" | "info" | "neutral";

interface StatusBadgeProps {
  tone: Tone;
  children: ReactNode;
}

const ICONS: Record<Tone, string> = {
  success: "M5 10.5 8.5 14 15 6", // check
  error: "M6 6l8 8M14 6l-8 8", // x
  warning: "M10 5v6M10 14.5v.5", // !
  info: "M10 9v6M10 5.5v.5", // i
  neutral: "M5 10h10", // -
};

export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return (
    <span className={`badge badge--${tone}`}>
      <svg
        className="badge__icon"
        viewBox="0 0 20 20"
        width="14"
        height="14"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={ICONS[tone]} />
      </svg>
      <span>{children}</span>
    </span>
  );
}

/**
 * Audit sonucunu semantik tona + okunur etikete esler (DESIGN 7.2 / 12).
 * ERROR ve NEEDS_REVIEW otomatik PASS/FAIL DEGILDIR; ayri tonlar kullanilir.
 */
export function ruleBadge(
  disposition: Disposition,
  decision: Decision,
): { tone: Tone; label: string } {
  if (disposition === "DECIDED" && decision === "PASS") {
    return { tone: "success", label: "Geçti" };
  }
  if (disposition === "DECIDED" && decision === "FAIL") {
    return { tone: "error", label: "Kaldı" };
  }
  if (disposition === "NEEDS_REVIEW") {
    return { tone: "warning", label: "İnceleme gerekli" };
  }
  if (disposition === "ERROR") {
    return { tone: "warning", label: "Hata" };
  }
  if (disposition === "NOT_APPLICABLE") {
    return { tone: "neutral", label: "Uygulanmaz" };
  }
  return { tone: "neutral", label: "Değerlendirilmedi" };
}
