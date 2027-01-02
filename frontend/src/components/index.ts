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
 *
 * Bento / cam katmani ve mikro-etkilesimler (3D Bento-Grid mimarisi):
 * | Bilesen         | Gorev                                                  |
 * |-----------------|--------------------------------------------------------|
 * | BentoGrid       | Asimetrik 12 sutunlu moduler izgara                    |
 * | BentoCard       | Imlec duyarli 3D egim + specular parlama tasiyan hucre |
 * | BentoLayer      | Kart icinde translateZ ile paralaks katman             |
 * | BentoPopOut     | Kart sinirindan tasan gorsel katman                    |
 * | GlassPanel      | Liquid glass yuzey (bulaniklik + ic kenar isigi)       |
 * | FanStack        | Ust uste kartlarin yelpaze gibi acilmasi               |
 * | AvatarGroup     | Imlece gore buyuyen (dock) avatar listesi + ripple     |
 * | LiveDot         | Canli durum noktasi, nefes alan hale                   |
 * | Odometer        | Dikey kayan rakam gosterimi                            |
 * | NumberField     | Odometer okumali, odak halkali sayi girisi             |
 * | Shake           | Dogrulama hatasinda yatay titresim                     |
 * | AnimatedCheckbox| Tikin stroke-dashoffset ile cizilerek belirmesi        |
 * | Tabs            | layoutId ile kayan etkin sekme gostergesi              |
 * | IconMorph       | Iki durum arasinda donerek donusen ikon                |
 * | TextDisperse    | Cikan metnin karakterlere dagilarak kaybolmasi         |
 * | RowCard         | Liste satirinin bagimsiz mini kart olarak davranmasi   |
 * | SplineChart     | Egri grafik; aktif nokta 3D yukselme + parilti         |
 */

export { AppShell } from "./AppShell";
export { AssistantPanel } from "./AssistantPanel";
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

// Bento / cam katmani
export { BentoGrid, BentoCard, BentoLayer, BentoPopOut } from "./Bento";
export { GlassPanel } from "./Glass";

// Mikro-etkilesimler
export { FanStack } from "./FanStack";
export { AvatarGroup } from "./AvatarGroup";
export { LiveDot } from "./LiveDot";
export { Odometer } from "./Odometer";
export { NumberField } from "./NumberField";
export { Shake } from "./Shake";
export { AnimatedCheckbox } from "./AnimatedCheckbox";
export { Tabs } from "./Tabs";
export { IconMorph } from "./IconMorph";
export { TextDisperse } from "./TextDisperse";
export { RowCardList, RowCard } from "./RowCard";
export { SplineChart } from "./SplineChart";

// Afis katmani
export { PosterWindow, PosterLabel } from "./PosterWindow";
export { BrandLoader } from "./BrandLoader";
export { ApproachScene } from "./ApproachScene";

// Destekleyiciler
export { CampusPoster, CampusScene } from "./CampusPoster";
export { DocumentStack } from "./DocumentStack";
export { EmptyState, Section } from "./Section";
export { Ribbon } from "./Ribbon";
export { Tilt3D } from "./Tilt3D";
export { Upload } from "./Upload";

export type { CardProps } from "./Card";
export type { CardSwapProps } from "./CardSwap";
export type { Tilt3DProps } from "./Tilt3D";
export type { PosterWindowProps } from "./PosterWindow";
export type { BrandLoaderProps } from "./BrandLoader";
export type { ApproachSceneProps } from "./ApproachScene";
