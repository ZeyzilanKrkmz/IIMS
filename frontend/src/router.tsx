/*
 * Rol bazli route'lar (docs/03 section 5): /student, /commission, /admin.
 * Route guard UX'tir; yetki backend'de zorunludur.
 */
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { StudentOverview } from "./screens/StudentOverview";
import { CommissionReview } from "./screens/CommissionReview";
import { AdminOverview } from "./screens/AdminOverview";
// Lab: panel kabugundan AYRI deney/showcase agaci (AppShell disinda).
import { LabShell } from "./lab/LabShell";
import { LabIndex } from "./lab/LabIndex";
import { LabRota } from "./lab/LabRota";
import { LabFlow } from "./lab/LabFlow";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/student" replace /> },
      { path: "student", element: <StudentOverview /> },
      { path: "commission", element: <CommissionReview /> },
      { path: "admin", element: <AdminOverview /> },
      { path: "*", element: <Navigate to="/student" replace /> },
    ],
  },
  {
    // Deney alani: kurumsal panel kurallarina bagli degil, kendi kabugu.
    path: "/lab",
    element: <LabShell />,
    children: [
      { index: true, element: <LabIndex /> },
      { path: "rota", element: <LabRota /> },
      { path: "akis", element: <LabFlow /> },
    ],
  },
]);
