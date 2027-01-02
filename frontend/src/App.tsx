import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { BrandLoader } from "@/components/BrandLoader";
import { EmptyState } from "@/components/Section";
import { Landing } from "@/screens/Landing";
import { RoleSelect } from "@/screens/RoleSelect";

/*
 * Rol ekranlari AYRI PAKETLERE bolunur (code splitting). Bu, BrandLoader'a
 * gercek bir is verir: gosterilen bekleme uydurma degil, paketin indirilmesi
 * suresidir. Giris sayfasi (Landing) bolunmez; ilk acilista hemen gorunur.
 */
const StudentOverview = lazy(() =>
  import("@/screens/StudentOverview").then((m) => ({ default: m.StudentOverview })),
);
const CommissionReview = lazy(() =>
  import("@/screens/CommissionReview").then((m) => ({ default: m.CommissionReview })),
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
 * rol kartlari `/giris` ekranindadir. Rol gorunumleri ayri route'lardir; bu
 * bir YETKI siniri degildir (auth yok).
 */
export function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/giris" element={<RoleSelect />} />
      <Route
        path="*"
        element={
          <AppShell>
            <Suspense fallback={<BrandLoader label="Görünüm yükleniyor" />}>
              <Routes>
                {/*
                  Her gorunum SEKMELIDIR: bolumler tek sayfada alt alta degil,
                  ayri sekmelerde durur ve sekme adresin parcasidir
                  (/student/rota gibi). Parcasiz adres de calisir; ekran ilk
                  sekmeye duser (bkz. lib/panelTabs.ts resolveTab).
                */}
                <Route path="/student/:tab?" element={<StudentOverview />} />
                <Route path="/commission/:tab?" element={<CommissionReview />} />
                <Route path="/admin/:tab?" element={<AdminOverview />} />
                <Route
                  path="*"
                  element={
                    <EmptyState title="Sayfa bulunamadı">
                      Aradığınız adres bu uygulamada tanımlı değil. Soldaki duraklardan bir görünüm
                      seçin.
                    </EmptyState>
                  }
                />
              </Routes>
            </Suspense>
          </AppShell>
        }
      />
    </Routes>
  );
}
