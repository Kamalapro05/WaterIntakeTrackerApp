import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { ErrorBanner, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { errorMessage, isApiError } from "../api/server";

export default function RegisterPage() {
  const { user, initializing, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (!initializing && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (name.trim().length < 2) local.name = "Name must be at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) local.email = "Please enter a valid email address.";
    if (password.length < 6) local.password = "Password must be at least 6 characters.";
    setFieldErrors(local);
    setFormError(null);
    if (Object.keys(local).length) return;

    setBusy(true);
    try {
      await register(name, email, password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (isApiError(err) && err.errors?.length) {
        const mapped: Record<string, string> = {};
        err.errors.forEach((fe) => {
          mapped[fe.field] = fe.message;
        });
        setFieldErrors(mapped);
      }
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (key: string) =>
    fieldErrors[key] ? (
      <p className="field-error" role="alert">
        {fieldErrors[key]}
      </p>
    ) : null;

  return (
    <AuthShell>
      <div className="card p-8">
        <h1 className="font-display text-[32px] leading-tight font-black text-ink">Join the current</h1>
        <p className="mt-1.5 text-sm font-medium text-ocean/75">
          Create a free account and start tracking every sip.
        </p>

        {formError && (
          <div className="mt-5">
            <ErrorBanner message={formError} />
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="reg-name">Full name</label>
            <input
              id="reg-name"
              className={`input ${fieldErrors.name ? "input-error" : ""}`}
              type="text"
              autoComplete="name"
              placeholder="Marina Del Mar"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {field("name")}
          </div>
          <div>
            <label className="label" htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              className={`input ${fieldErrors.email ? "input-error" : ""}`}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {field("email")}
          </div>
          <div>
            <label className="label" htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              className={`input ${fieldErrors.password ? "input-error" : ""}`}
              type="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {field("password")}
          </div>
          <button type="submit" className="btn-primary btn-lg w-full" disabled={busy}>
            {busy && <Spinner />}
            {busy ? "Making waves…" : "Create account"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm font-semibold text-ocean/75">
        Already have an account?{" "}
        <Link to="/login" className="font-extrabold text-tide underline-offset-4 transition-colors hover:text-ocean hover:underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
