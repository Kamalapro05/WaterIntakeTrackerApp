import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import * as api from "../api/server";
import { errorMessage, isApiError } from "../api/server";
import {
  ErrorBanner,
  IconCup,
  IconTarget,
  Reveal,
  Skeleton,
  Spinner,
  avatarTone,
  formatMl,
  initials,
} from "../components/ui";
import type { AdminUserRow } from "../types";

export default function AdminGoalSettingsPage() {
  const { token } = useAuth();
  const toast = useToast();

  const [currentGoal, setCurrentGoal] = useState<number | null>(null);
  const [rows, setRows] = useState<AdminUserRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [draft, setDraft] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoadError(null);
      const [goal, users] = await Promise.all([api.getGoal(token), api.listUsers(token)]);
      setCurrentGoal(goal.dailyGoalMl);
      setDraft(String(goal.dailyGoalMl));
      setRows(users);
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    const parsed = draft.trim() === "" ? NaN : Number(draft);
    if (Number.isNaN(parsed)) {
      setFieldError("Enter the goal as a number of millilitres.");
      return;
    }
    if (parsed <= 0) {
      setFieldError("Daily goal must be a positive number.");
      return;
    }
    setFieldError(null);
    setSaving(true);
    try {
      const res = await api.updateGoal(token, Math.round(parsed));
      setCurrentGoal(res.dailyGoalMl);
      toast.push("success", "Daily goal updated", `The new global default is ${formatMl(res.dailyGoalMl)}.`);
      await load();
    } catch (err) {
      if (isApiError(err) && err.errors?.length) setFieldError(err.errors[0].message);
      else toast.push("error", "Couldn't save goal", errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const overrides = rows?.filter((r) => r.goalIsCustom) ?? [];
  const draftNum = Number(draft);
  const glasses = Number.isFinite(draftNum) && draftNum > 0 ? Math.round(draftNum / 250) : null;
  const dirty = currentGoal !== null && draft.trim() !== "" && Number(draft) !== currentGoal;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 lg:py-10">
      <div className="anim-fade-up">
        <p className="text-[11.5px] font-extrabold tracking-[0.2em] text-tide uppercase">Admin console</p>
        <h1 className="font-display mt-1.5 text-[34px] leading-tight font-black text-ink">Goal settings</h1>
        <p className="mt-1.5 max-w-xl text-sm font-semibold text-ocean/70">
          The global default applies to every member who hasn't set a personal goal. If nothing is configured anywhere,
          Ripple gracefully falls back to 2,000 ml.
        </p>
      </div>

      {loadError && (
        <div className="mt-6 space-y-3">
          <ErrorBanner message={loadError} />
          <button className="btn-ghost btn-sm" onClick={() => void load()}>Try again</button>
        </div>
      )}

      {loading && currentGoal === null ? (
        <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_340px]">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ) : currentGoal !== null ? (
        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <Reveal>
            <section className="card p-7">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-tide/12 text-tide">
                  <IconTarget className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">Global daily goal</h2>
                  <p className="text-xs font-bold text-ocean/55">applies to members without a personal override</p>
                </div>
              </div>

              <p className="font-display mt-6 text-[64px] leading-none font-black text-ink tabular-nums">
                {currentGoal.toLocaleString("en-US")}
                <span className="ml-2 text-xl font-bold text-ocean/55">ml / day</span>
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-ocean/65">
                <IconCup className="h-4 w-4 text-tide" />
                roughly {Math.max(1, Math.round(currentGoal / 250))} standard 250 ml glasses
              </p>

              <div className="mt-7 border-t border-line/70 pt-6">
                <label className="label" htmlFor="goal-input">Set a new default</label>
                <div className="flex items-stretch gap-2.5">
                  <div className="relative flex-1">
                    <input
                      id="goal-input"
                      className={`input pr-11 tabular-nums ${fieldError ? "input-error" : ""}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        if (fieldError) setFieldError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void save();
                      }}
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[13px] font-extrabold text-ocean/45">ml</span>
                  </div>
                  <button className="btn-primary" onClick={() => void save()} disabled={saving || !dirty}>
                    {saving && <Spinner />}
                    {saving ? "Saving…" : "Save goal"}
                  </button>
                </div>
                {fieldError ? (
                  <p className="field-error" role="alert">{fieldError}</p>
                ) : (
                  <p className="mt-2 text-xs font-semibold text-ocean/55">
                    {glasses !== null
                      ? `≈ ${glasses} ${glasses === 1 ? "glass" : "glasses"} of 250 ml${dirty ? " · unsaved change" : ""}`
                      : "Enter a positive number of millilitres."}
                  </p>
                )}
              </div>
            </section>
          </Reveal>

          <Reveal delay={110}>
            <aside className="card p-6">
              <h3 className="font-display text-base font-bold text-ink">Personal overrides</h3>
              <p className="mt-1 text-xs font-semibold text-ocean/60">
                These members follow their own goal instead of the default.
              </p>
              {overrides.length === 0 ? (
                <p className="mt-5 rounded-xl border border-dashed border-line bg-white/60 px-4 py-6 text-center text-sm font-semibold text-ocean/55">
                  No overrides — everyone is on the global default.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {overrides.map((u) => (
                    <li
                      key={u.id}
                      className="flex items-center gap-3 rounded-xl border border-line bg-white/70 px-3.5 py-2.5 transition-colors hover:border-tide/35"
                    >
                      <span className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold ${avatarTone(u.name)}`}>
                        {initials(u.name)}
                      </span>
                      <div className="min-w-0 flex-1 leading-tight">
                        <p className="truncate text-sm font-extrabold text-ink">{u.name}</p>
                        <p className="text-[11px] font-bold text-ocean/55">{u.email}</p>
                      </div>
                      <span className="rounded-full bg-sun/15 px-2.5 py-1 text-xs font-extrabold text-[#8f6212] tabular-nums">
                        {formatMl(u.goalMl)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
          </Reveal>
        </div>
      ) : null}
    </div>
  );
}
