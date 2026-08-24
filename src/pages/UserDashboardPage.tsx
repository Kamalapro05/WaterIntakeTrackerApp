import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import IntakeForm from "../components/IntakeForm";
import WaveGauge from "../components/WaveGauge";
import { useAuth } from "../context/AuthContext";
import * as api from "../api/server";
import { errorMessage } from "../api/server";
import type { DayGroup, TodaySummary } from "../types";
import { dateKey } from "../api/db";
import {
  ErrorBanner,
  IconCalendar,
  IconClock,
  IconDroplet,
  IconHistory,
  IconTarget,
  Reveal,
  Skeleton,
  formatMl,
  greeting,
} from "../components/ui";

/** Tiny bar chart of the last 7 days with a dashed goal line. */
function WeeklyStrip({ groups, goalMl }: { groups: DayGroup[]; goalMl: number }) {
  const bars = useMemo(() => {
    const byDate = new Map(groups.map((g) => [g.date, g.totalMl]));
    const out: { key: string; label: string; total: number; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = dateKey(d);
      out.push({
        key,
        label: d.toLocaleDateString("en-GB", { weekday: "short" }).slice(0, 2),
        total: byDate.get(key) ?? 0,
        isToday: i === 0,
      });
    }
    return out;
  }, [groups]);

  const max = Math.max(goalMl, ...bars.map((b) => b.total), 1);
  const goalPct = (goalMl / max) * 100;

  return (
    <div>
      <div className="relative">
        {/* goal line */}
        <div
          className="pointer-events-none absolute right-0 left-0 z-10 border-t-2 border-dashed border-coral/50"
          style={{ bottom: `${goalPct}%` }}
        >
          <span className="absolute -top-2.5 right-0 rounded-full bg-coral/12 px-2 py-px text-[9.5px] font-extrabold tracking-widest text-coraldeep uppercase">
            goal
          </span>
        </div>
        <div className="flex h-28 items-end gap-2 sm:gap-3">
          {bars.map((b, i) => (
            <div key={b.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[10px] font-extrabold text-ocean/60 tabular-nums opacity-0 transition-opacity group-hover:opacity-100">
                {b.total > 0 ? (b.total / 1000).toFixed(1) : "0"}L
              </span>
              <div
                className={`anim-bar w-full rounded-[9px] transition-colors ${
                  b.isToday
                    ? "bg-gradient-to-t from-tide to-aqua shadow-[0_8px_18px_-8px_rgba(14,124,140,0.7)]"
                    : "bg-seafoam group-hover:bg-aqua/60"
                } ${b.total === 0 ? "min-h-[4px] opacity-60" : ""}`}
                style={{ height: `${Math.max((b.total / max) * 100, 3)}%`, animationDelay: `${i * 70}ms` }}
                title={`${b.label}: ${formatMl(b.total)}`}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {bars.map((b) => (
          <span
            key={b.key}
            className={`flex-1 text-center text-[10.5px] font-extrabold tracking-wide uppercase ${
              b.isToday ? "text-tide" : "text-ocean/45"
            }`}
          >
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function UserDashboardPage() {
  const { user, token } = useAuth();
  const [today, setToday] = useState<TodaySummary | null>(null);
  const [groups, setGroups] = useState<DayGroup[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [t, h] = await Promise.all([api.getToday(token), api.getHistory(token)]);
      setToday(t);
      setGroups(h);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const firstName = user?.name.split(" ")[0] ?? "there";
  const dateLabel = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const goalIsCustom = (user?.dailyGoalMl ?? null) != null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:py-10">
      {/* header */}
      <div className="anim-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11.5px] font-extrabold tracking-[0.2em] text-tide uppercase">{dateLabel}</p>
          <h1 className="font-display mt-1.5 text-[34px] leading-tight font-black text-ink">
            {greeting()}, {firstName}.
          </h1>
          <p className="mt-1 text-sm font-semibold text-ocean/70">
            {today && today.remainingMl > 0
              ? `${formatMl(today.remainingMl)} to go — let's close the tide gap.`
              : today
                ? "Daily goal met. Anything more is bonus current."
                : "Here's how your hydration is flowing."}
          </p>
        </div>
        <Link to="/history" className="btn-ghost">
          <IconHistory className="h-4 w-4" />
          Full history
        </Link>
      </div>

      {error && (
        <div className="mt-6 space-y-3">
          <ErrorBanner message={error} />
          <button className="btn-ghost btn-sm" onClick={() => void load()}>Try again</button>
        </div>
      )}

      {loading && !today ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[430px_1fr]">
          <div className="card p-6">
            <Skeleton className="mx-auto h-64 w-64 rounded-full" />
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Skeleton className="h-20" /><Skeleton className="h-20" />
              <Skeleton className="h-20" /><Skeleton className="h-20" />
            </div>
          </div>
          <div className="space-y-6">
            <div className="card p-6"><Skeleton className="h-44" /></div>
            <div className="card p-6"><Skeleton className="h-40" /></div>
          </div>
        </div>
      ) : today && groups ? (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[430px_1fr]">
          {/* left: gauge + stats */}
          <Reveal>
            <section className="card p-6" aria-label="Today's progress">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-ink">Today's tide</h2>
                <span className="flex items-center gap-1.5 rounded-full bg-seafoam/60 px-2.5 py-1 text-[10px] font-extrabold tracking-[0.16em] text-ocean uppercase">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-tide" />
                  live
                </span>
              </div>
              <div className="mt-4">
                <WaveGauge totalMl={today.totalMl} goalMl={today.goalMl} />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-[14px] border border-line bg-white/75 p-3.5 transition-colors hover:border-tide/35">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.14em] text-ocean/55 uppercase">
                    <IconDroplet className="h-3.5 w-3.5 text-tide" /> Total today
                  </p>
                  <p className="font-display mt-1.5 text-[21px] leading-none font-black text-ink tabular-nums">
                    {formatMl(today.totalMl)}
                  </p>
                </div>
                <div className="rounded-[14px] border border-line bg-white/75 p-3.5 transition-colors hover:border-tide/35">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.14em] text-ocean/55 uppercase">
                    <IconTarget className="h-3.5 w-3.5 text-tide" /> Goal
                  </p>
                  <p className="font-display mt-1.5 text-[21px] leading-none font-black text-ink tabular-nums">
                    {formatMl(today.goalMl)}
                  </p>
                  <p className="mt-1 text-[10px] font-bold text-ocean/50">{goalIsCustom ? "personalised" : "default"}</p>
                </div>
                <div className="rounded-[14px] border border-line bg-white/75 p-3.5 transition-colors hover:border-tide/35">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.14em] text-ocean/55 uppercase">
                    <IconClock className="h-3.5 w-3.5 text-tide" /> Remaining
                  </p>
                  <p className="font-display mt-1.5 text-[21px] leading-none font-black text-ink tabular-nums">
                    {today.remainingMl > 0 ? formatMl(today.remainingMl) : "0 ml"}
                  </p>
                  <p className="mt-1 text-[10px] font-bold text-ocean/50">
                    {today.remainingMl > 0 ? "still to sip" : "goal met — nice!"}
                  </p>
                </div>
                <div className="rounded-[14px] border border-line bg-white/75 p-3.5 transition-colors hover:border-tide/35">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.14em] text-ocean/55 uppercase">
                    <IconCalendar className="h-3.5 w-3.5 text-tide" /> Entries
                  </p>
                  <p className="font-display mt-1.5 text-[21px] leading-none font-black text-ink tabular-nums">
                    {today.entryCount}
                  </p>
                  <p className="mt-1 text-[10px] font-bold text-ocean/50">
                    {today.entryCount === 1 ? "drink logged" : "drinks logged"}
                  </p>
                </div>
              </div>
            </section>
          </Reveal>

          {/* right: log + trend */}
          <div className="space-y-6">
            <Reveal delay={90}>
              <section className="card p-6" aria-label="Log a drink">
                <h2 className="font-display text-lg font-bold text-ink">Log a drink</h2>
                <p className="mt-0.5 text-[13px] font-medium text-ocean/65">
                  Tap a preset or dial in the exact amount.
                </p>
                <div className="mt-5">
                  <IntakeForm token={token} onLogged={() => void load()} />
                </div>
              </section>
            </Reveal>

            <Reveal delay={160}>
              <section className="card p-6" aria-label="Last seven days">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-lg font-bold text-ink">Last 7 days</h2>
                  <p className="text-xs font-bold text-ocean/55">hover bars for totals</p>
                </div>
                <div className="mt-5">
                  <WeeklyStrip groups={groups} goalMl={today.goalMl} />
                </div>
              </section>
            </Reveal>
          </div>
        </div>
      ) : null}
    </div>
  );
}
