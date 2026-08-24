import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";
import { Spinner } from "./ui";

function SessionSplash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <Logo className="anim-bob h-14 w-14" />
      <div className="flex items-center gap-2.5 text-ocean/70">
        <Spinner className="h-4 w-4" />
        <span className="text-sm font-bold">Wading in…</span>
      </div>
    </div>
  );
}

/** Requires any authenticated user → otherwise bounce to /login. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <SessionSplash />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

/** Requires an admin → guests go to /login, members go to their dashboard. */
export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <SessionSplash />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
