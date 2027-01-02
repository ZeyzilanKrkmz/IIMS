import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { ROLE_HOME, useRoleSession, type ViewRole } from "@/lib/roleSession";

/**
 * Rol kapisi. Rol secilmemisse giris (rol secimi) ekranina, baska bir rol seciliyse o
 * rolun kendi paneline yonlendirir; yasak panelin cocugu HIC render edilmez. Bu bir
 * gorunum kapisidir, yetki siniri degil (bkz. roleSession.tsx).
 *
 * `role` verilmezse yalnizca "bir rol secilmis olmasi" aranir (kabuk ve bulunamadi sayfasi).
 */
export function RequireRole({
  role,
  children,
}: {
  role?: ViewRole;
  children: ReactNode;
}) {
  const session = useRoleSession();
  if (session.role === null) return <Navigate to="/giris" replace />;
  if (role !== undefined && session.role !== role) {
    return <Navigate to={ROLE_HOME[session.role]} replace />;
  }
  return <>{children}</>;
}
