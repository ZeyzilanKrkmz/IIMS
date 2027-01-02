import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/*
 * Gorunum rolu oturumu.
 *
 * UYARI: bu bir KIMLIK DOGRULAMA DEGILDIR. Parola, imza veya sunucu oturumu yoktur;
 * secim tarayicida `sessionStorage`'da durur (sekme kapaninca biter) ve kullanici
 * devtools ile degistirebilir. Amaci, secilen rolun DISINDAKI panelleri gostermemektir.
 * Gercek sinir backend'in object-level denetimidir (D4, ADR-0005/0006); FR-002 ve Q-02
 * kararlari gelene kadar bu bir gorunum kapisidir, yetki siniri degil.
 */

export const VIEW_ROLES = ["student", "commission", "admin"] as const;
export type ViewRole = (typeof VIEW_ROLES)[number];

/** Her rolun kendi paneli (ve yonlendirme hedefi). */
export const ROLE_HOME: Readonly<Record<ViewRole, string>> = {
  student: "/student",
  commission: "/commission",
  admin: "/admin",
};

export const ROLE_STORAGE_KEY = "iims.view-role";

function isViewRole(value: unknown): value is ViewRole {
  return (
    typeof value === "string" &&
    (VIEW_ROLES as readonly string[]).includes(value)
  );
}

function readStoredRole(): ViewRole | null {
  try {
    const raw = window.sessionStorage.getItem(ROLE_STORAGE_KEY);
    return isViewRole(raw) ? raw : null;
  } catch {
    return null; // Depolama kapali: rol yok sayilir, panel acilmaz (guvenli yon).
  }
}

function writeStoredRole(role: ViewRole | null): void {
  try {
    if (role === null) window.sessionStorage.removeItem(ROLE_STORAGE_KEY);
    else window.sessionStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // Depolama kapali olabilir; secim yine de bu sayfa omru boyunca bellekte gecerlidir.
  }
}

interface RoleSession {
  /** Secili gorunum rolu; yoksa `null` (hicbir panel acilmaz). */
  role: ViewRole | null;
  selectRole: (role: ViewRole) => void;
  clearRole: () => void;
}

const RoleSessionContext = createContext<RoleSession | null>(null);

export function RoleSessionProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<ViewRole | null>(readStoredRole);

  const selectRole = useCallback((next: ViewRole) => {
    writeStoredRole(next);
    setRole(next);
  }, []);
  const clearRole = useCallback(() => {
    writeStoredRole(null);
    setRole(null);
  }, []);

  const value = useMemo(
    () => ({ role, selectRole, clearRole }),
    [role, selectRole, clearRole],
  );
  return (
    <RoleSessionContext.Provider value={value}>
      {children}
    </RoleSessionContext.Provider>
  );
}

export function useRoleSession(): RoleSession {
  const ctx = useContext(RoleSessionContext);
  if (ctx === null)
    throw new Error(
      "useRoleSession yalnızca RoleSessionProvider içinde kullanılır",
    );
  return ctx;
}
