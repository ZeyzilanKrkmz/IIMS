/*
 * Rol bazli route'lar (docs/03 section 5): /student, /commission, /admin.
 * Route guard UX'tir; yetki backend'de zorunludur.
 */
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { StudentOverview } from "./screens/StudentOverview";
import { CommissionReview } from "./screens/CommissionReview";
import { AdminOverview } from "./screens/AdminOverview";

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
]);
