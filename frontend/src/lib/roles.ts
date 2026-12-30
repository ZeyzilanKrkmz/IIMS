/*
 * Rol tanimlari (DESIGN 3 "Rol bazli hibrit").
 *
 * ONEMLI: Buradaki rol secimi yalnizca UX/gorunum icindir. docs/03 section 10
 * ve AGENTS.md geregi GERCEK yetkilendirme backend'de (kullanici + kaynak
 * duzeyinde) yapilir; frontend rol gorunumu backend authorization DEGILDIR.
 * Audit API su an auth'suz (dev-only), bu yuzden tum ekranlar DEMO kabul edilir.
 */

export type Role = "student" | "commission" | "admin";

export interface RoleMeta {
  readonly id: Role;
  readonly path: string;
  readonly label: string;
  /** DESIGN 3: gorsel yogunluk varyanti (ayni token, farkli yogunluk). */
  readonly density: "airy" | "compact";
}

export const ROLES: readonly RoleMeta[] = [
  { id: "student", path: "/student", label: "Öğrenci", density: "airy" },
  { id: "commission", path: "/commission", label: "Komisyon", density: "compact" },
  { id: "admin", path: "/admin", label: "Yönetici", density: "compact" },
] as const;

export function roleByPath(pathname: string): RoleMeta | undefined {
  return ROLES.find((r) => pathname.startsWith(r.path));
}
