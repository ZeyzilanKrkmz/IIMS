/*
 * MOCK yonetici verisi - tamamen sentetik (DESIGN 7.3 / 12).
 * Gercek metrik/kurum verisi DEGILDIR. Stacked bar donem/kategori tanimlari
 * gercek raporlama sozlesmesi netlesene kadar demo'dur (DESIGN 7.3).
 */

export interface SummaryStat {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly hint: string;
}

export interface StackSegment {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly color: string;
}

export interface StackPeriod {
  readonly period: string;
  readonly segments: readonly StackSegment[];
}

export interface RuleConfigRow {
  readonly code: string;
  readonly title: string;
  readonly mode: "K" | "V" | "H";
  readonly status: "active" | "pending";
}

export const SUMMARY_STATS: readonly SummaryStat[] = [
  { id: "s-open", label: "Açık başvuru", value: 42, hint: "İnceleme bekleyen" },
  { id: "s-review", label: "Komisyonda", value: 11, hint: "Aktif inceleme" },
  { id: "s-done", label: "Sonuçlanan", value: 87, hint: "Bu dönem" },
  { id: "s-rules", label: "Aktif kural", value: 25, hint: "18 K / 4 V / 3 H" },
];

/** DESIGN 7.3 / 10: gercek veri degisiminde gecis; her zaman erisilebilir tablo karsiligi. */
export const STACK_SEGMENT_KEYS = [
  { key: "approved", label: "Onaylandı", color: "var(--semantic-success)" },
  { key: "review", label: "İncelemede", color: "var(--semantic-info)" },
  { key: "rejected", label: "Reddedildi", color: "var(--semantic-error)" },
] as const;

export const STACK_DATA: readonly StackPeriod[] = [
  {
    period: "Eylül",
    segments: [
      { key: "approved", label: "Onaylandı", value: 18, color: "var(--semantic-success)" },
      { key: "review", label: "İncelemede", value: 6, color: "var(--semantic-info)" },
      { key: "rejected", label: "Reddedildi", value: 3, color: "var(--semantic-error)" },
    ],
  },
  {
    period: "Ekim",
    segments: [
      { key: "approved", label: "Onaylandı", value: 24, color: "var(--semantic-success)" },
      { key: "review", label: "İncelemede", value: 9, color: "var(--semantic-info)" },
      { key: "rejected", label: "Reddedildi", value: 4, color: "var(--semantic-error)" },
    ],
  },
  {
    period: "Kasım",
    segments: [
      { key: "approved", label: "Onaylandı", value: 31, color: "var(--semantic-success)" },
      { key: "review", label: "İncelemede", value: 11, color: "var(--semantic-info)" },
      { key: "rejected", label: "Reddedildi", value: 5, color: "var(--semantic-error)" },
    ],
  },
];

export const RULE_CONFIG: readonly RuleConfigRow[] = [
  { code: "BR-EK1-001", title: "Öğrenci numarası", mode: "K", status: "active" },
  { code: "BR-EK1-012", title: "Tarih sırası", mode: "K", status: "active" },
  { code: "BR-EK1-021", title: "Yükleme son tarihi", mode: "K", status: "active" },
  { code: "BR-EK1-026", title: "İş günü uygunluğu", mode: "K", status: "active" },
  { code: "BR-EK1-000", title: "Form şablonu / rota", mode: "V", status: "pending" },
  { code: "BR-EK1-019", title: "Kurum kaşesi", mode: "H", status: "pending" },
];
