import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import BubbleField from "./components/BubbleField";
import Navbar from "./components/Navbar";
import { AdminRoute, ProtectedRoute } from "./components/Guards";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import UserDashboardPage from "./pages/UserDashboardPage";
import UserHistoryPage from "./pages/UserHistoryPage";
import AdminUsersPage from "./pages/AdminUsersPage";
import AdminUserHistoryPage from "./pages/AdminUserHistoryPage";
import AdminGoalSettingsPage from "./pages/AdminGoalSettingsPage";
import NotFoundPage from "./pages/NotFoundPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function Shell() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register");

  return (
    <div className="relative min-h-screen">
      {/* ambient bubble layer behind everything */}
      {!isAuthPage && (
        <div className="fixed inset-0 z-0">
          <BubbleField count={11} />
        </div>
      )}

      {!isAuthPage && user && <Navbar />}

      <main className="relative z-10">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <UserDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <UserHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminRoute>
                <AdminUsersPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/users/:id/history"
            element={
              <AdminRoute>
                <AdminUserHistoryPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <AdminRoute>
                <AdminGoalSettingsPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <HashRouter>
          <ScrollToTop />
          <Shell />
        </HashRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
