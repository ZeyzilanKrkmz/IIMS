import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { BrandLoader } from "@/components/BrandLoader";
import { RequireRole } from "@/components/RequireRole";
import { EmptyState } from "@/components/Section";
import { RoleSessionProvider } from "@/lib/roleSession";
import { Landing } from "@/screens/Landing";
import { RoleSelect } from "@/screens/RoleSelect";

/*
 * Rol ekranlari AYRI PAKETLERE bolunur (code splitting). Bu, BrandLoader'a
 * gercek bir is verir: gosterilen bekleme uydurma degil, paketin indirilmesi
 * suresidir. Giris sayfasi (Landing) bolunmez; ilk acilista hemen gorunur.
 */
const StudentOverview = lazy(() =>
  import("@/screens/StudentOverview").then((m) => ({
    default: m.StudentOverview,
  })),
);
const CommissionReview = lazy(() =>
  import("@/screens/CommissionReview").then((m) => ({
    default: m.CommissionReview,
  })),
);
const AdminOverview = lazy(() =>
  import("@/screens/AdminOverview").then((m) => ({ default: m.AdminOverview })),
);

/**
 * Rota tablosu (docs/03 s.5 karari: React Router).
 *
 * Karsilama (`/`) ve gorunum secimi (`/giris`) uygulama kabugunun DISINDADIR:
 * afis kompozisyonu tam genislik ister ve o noktada henuz bir rol
 * secilmemistir. Karsilama ekrani yalnizca afistir; baslik, demo uyarisi ve
 * rol kartlari `/giris` ekranindadir. Rol gorunumleri ayri route'lardir ve
 * `RequireRole` ile korunur: secilen rolun disindaki paneller render edilmez. Bu bir
 * GORUNUM kapisidir, YETKI siniri degil (kimlik dogrulama yok; backend D4 ayri katman).
 */
export function App() {
  return (
    <RoleSessionProvider>
      <AppRoutes />
    </RoleSessionProvider>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/giris" element={<RoleSelect />} />
      <Route
        path="*"
        element={
          <RequireRole>
            <AppShell>
              <Suspense fallback={<BrandLoader label="Görünüm yükleniyor" />}>
                <Routes>
                  {/*
                    Her gorunum SEKMELIDIR: sekme adresin parcasidir (/student/rota gibi).
                    Parcasiz adres de calisir; ekran ilk sekmeye duser (lib/panelTabs.ts
                    resolveTab). Rol kapisi sekmeli adresleri de kapsar: `:tab?` ayni
                    RequireRole sarmalayicisinin icindedir.
                  */}
                  <Route
                    path="/student/:tab?"
                    element={
                      <RequireRole role="student">
                        <StudentOverview />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/commission/:tab?"
                    element={
                      <RequireRole role="commission">
                        <CommissionReview />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="/admin/:tab?"
                    element={
                      <RequireRole role="admin">
                        <AdminOverview />
                      </RequireRole>
                    }
                  />
                  <Route
                    path="*"
                    element={
                      <EmptyState title="Sayfa bulunamadı">
                        Aradığınız adres bu uygulamada tanımlı değil. Soldaki
                        duraklardan bir görünüm seçin.
                      </EmptyState>
                    }
                  />
                </Routes>
              </Suspense>
            </AppShell>
          </RequireRole>
        }
      />
    </Routes>
  );
}
