import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { StudentOverview } from "@/screens/StudentOverview";
import { CommissionReview } from "@/screens/CommissionReview";
import { AdminOverview } from "@/screens/AdminOverview";
import { EmptyState } from "@/components/Section";

/**
 * Rota tablosu (docs/03 s.5 karari: React Router).
 * Rol gorunumleri ayri route'lardir; bu bir YETKI siniri degildir (auth yok).
 */
export function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/student" replace />} />
        <Route path="/student" element={<StudentOverview />} />
        <Route path="/commission" element={<CommissionReview />} />
        <Route path="/admin" element={<AdminOverview />} />
        <Route
          path="*"
          element={
            <EmptyState title="Sayfa bulunamadı">
              Aradığınız adres bu uygulamada tanımlı değil. Soldaki duraklardan bir görünüm seçin.
            </EmptyState>
          }
        />
      </Routes>
    </AppShell>
  );
}
