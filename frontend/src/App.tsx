import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { BrandLoader } from "@/components/BrandLoader";
import { EmptyState } from "@/components/Section";
import { Landing } from "@/screens/Landing";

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
 * Giris sayfasi uygulama kabugunun DISINDADIR: afis kompozisyonu tam genislik
 * ister ve o noktada henuz bir rol secilmemistir. Rol gorunumleri ayri
 * route'lardir; bu bir YETKI siniri degildir (auth yok).
 */
export function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route
        path="*"
        element={
          <AppShell>
            <Suspense fallback={<BrandLoader label="Görünüm yükleniyor" />}>
              <Routes>
                <Route path="/student" element={<StudentOverview />} />
                <Route path="/commission" element={<CommissionReview />} />
                <Route path="/admin" element={<AdminOverview />} />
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
