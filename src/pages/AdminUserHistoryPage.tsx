import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import HistoryList from "../components/HistoryList";
import { useAuth } from "../context/AuthContext";
import * as api from "../api/server";
import { errorMessage } from "../api/server";
import type { DayGroup, User } from "../types";
import {
  ErrorBanner,
  IconArrowLeft,
  IconEye,
  Reveal,
  RoleBadge,
  Skeleton,
  avatarTone,
  formatMl,
  initials,
} from "../components/ui";

export default function AdminUserHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const [member, setMember] = useState<User | null>(null);
  const [groups, setGroups] = useState<DayGroup[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setError(null);
      const res = await api.getUserHistory(token, id);
      setMember(res.user);
      setGroups(res.groups);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalAllTime = groups?.reduce((n, g) => n + g.totalMl, 0) ?? 0;
  const entryCount = groups?.reduce((n, g) => n + g.entries.length, 0) ?? 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 lg:py-10">
      <Link to="/admin/users" className="btn-ghost btn-sm anim-fade-up">
        <IconArrowLeft className="h-4 w-4" />
        All members
      </Link>

      {error && (
        <div className="mt-6 space-y-3">
          <ErrorBanner message={error} />
          <Link to="/admin/users" className="btn-ghost btn-sm">Back to members</Link>
        </div>
      )}

      {loading && !member ? (
        <div className="mt-6 space-y-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : member && groups ? (
        <>
          <Reveal>
            <section className="card mt-6 p-6">
              <div className="flex flex-wrap items-center gap-4">
                <span className={`flex h-14 w-14 items-center justify-center rounded-full text-lg font-extrabold shadow-sm ${avatarTone(member.name)}`}>
                  {initials(member.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-2xl leading-tight font-black text-ink">{member.name}</h1>
                    <RoleBadge role={member.role} />
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-ocean/65">{member.email}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-xl leading-none font-black text-tide tabular-nums">{formatMl(totalAllTime)}</p>
                  <p className="mt-1 text-[10.5px] font-extrabold tracking-[0.14em] text-ocean/50 uppercase">
                    all-time · {entryCount} entries
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line/70 pt-4 text-[13px] font-bold text-ocean/75">
                <span className="rounded-full bg-seafoam/60 px-3 py-1 tabular-nums">goal · {formatMl(groups[0]?.goalMl ?? 2000)}</span>
                {member.dailyGoalMl != null ? (
                  <span className="rounded-full bg-sun/15 px-3 py-1 text-[#8f6212]">personal override</span>
                ) : (
                  <span className="rounded-full border border-line px-3 py-1">global default</span>
                )}
                <span className="ml-auto flex items-center gap-1.5 text-ocean/55">
                  <IconEye className="h-4 w-4" />
                  read-only view
                </span>
              </div>
            </section>
          </Reveal>

          <div className="mt-6">
            <HistoryList groups={groups} readOnly />
          </div>
        </>
      ) : null}
    </div>
  );
}
