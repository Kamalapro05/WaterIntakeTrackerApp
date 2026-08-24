import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { ErrorBanner, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { DEMO_ACCOUNTS } from "../api/db";
import { errorMessage } from "../api/server";

export default function LoginPage() {
  const { user, isAdmin, initializing, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!initializing && user) {
    return <Navigate to={isAdmin ? "/admin/users" : "/dashboard"} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const logged = await login(email, password);
      navigate(logged.role === "admin" ? "/admin/users" : "/dashboard", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <div className="card p-8">
        <h1 className="font-display text-[32px] leading-tight font-black text-ink">Welcome back</h1>
        <p className="mt-1.5 text-sm font-medium text-ocean/75">Log in to keep your tide rising.</p>

        {error && (
          <div className="mt-5">
            <ErrorBanner message={error} />
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary btn-lg w-full" disabled={busy}>
            {busy && <Spinner />}
            {busy ? "Diving in…" : "Log in"}
          </button>
        </form>

        <div className="mt-6 border-t border-line pt-5">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-ocean/50 uppercase">Try a demo account</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="cursor-pointer rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-bold text-ocean transition-all duration-150 hover:border-tide/50 hover:bg-seafoam/50 hover:text-ink active:scale-95"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                  setError(null);
                }}
              >
                {acc.label} · <span className="text-tide">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-6 text-center text-sm font-semibold text-ocean/75">
        New to Ripple?{" "}
        <Link to="/register" className="font-extrabold text-tide underline-offset-4 transition-colors hover:text-ocean hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
