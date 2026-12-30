/*
 * Bilesen envanteri (tek giris noktasi).
 *
 * Adlandirma kullanicinin kanonik listesiyle hizalidir. docs/DESIGN.md s.8'de
 * gecen "DocumentStack" bu listede CardSwap uzerine kurulu ince bir kullanim
 * olarak durur: gecis/fizik mekanizmasi CardSwap'te, belge icerigi
 * DocumentStack'tedir (s.14.5 "uc CardSwap varyanti").
 *
 * | Bilesen         | Gorev                                                  |
 * |-----------------|--------------------------------------------------------|
 * | AppShell        | Uygulama kabugu / layout (rota rayi + icerik)          |
 * | Button          | Temel buton (disabled / loading / errored durumlari)   |
 * | Card            | Kart konteyner (istege bagli 3D egim)                  |
 * | CardSwap        | Kartlar arasi katmanli 3D gecis + fizik                |
 * | DemoBanner      | "DEMO - sentetik veri" uyari seridi                    |
 * | GradientText    | Gradyan baslik metni                                   |
 * | RouteLine       | Staj surec hatti (durum adimlari cizgisi)              |
 * | RouteSendButton | Hat uzerinde ilerletme / gonderme aksiyonu             |
 * | StackedBars     | Yonetici icin yigilmis cubuk grafik (donem x kategori) |
 * | StatusBadge     | Durum rozeti (PASS / FAIL / REVIEW vb.)                |
 * | VersionStack    | Revizyon / surum yigini gorunumu                       |
 *
 * Destekleyici bilesenler: Section, EmptyState, Upload, Tilt3D, Ribbon,
 * CampusPoster, DocumentStack.
 */

export { AppShell } from "./AppShell";
export { Button } from "./Button";
export { Card, CardHeader, CardTitle } from "./Card";
export { CardSwap } from "./CardSwap";
export { DemoBanner } from "./DemoBanner";
export { GradientText } from "./GradientText";
export { RouteLine } from "./RouteLine";
export { RouteSendButton } from "./RouteSendButton";
export { StackedBars } from "./StackedBars";
export { StatusBadge } from "./StatusBadge";
export { VersionStack } from "./VersionStack";

// Destekleyiciler
export { CampusPoster } from "./CampusPoster";
export { DocumentStack } from "./DocumentStack";
export { EmptyState, Section } from "./Section";
export { Ribbon } from "./Ribbon";
export { Tilt3D } from "./Tilt3D";
export { Upload } from "./Upload";

export type { CardProps } from "./Card";
export type { CardSwapProps } from "./CardSwap";
export type { Tilt3DProps } from "./Tilt3D";
