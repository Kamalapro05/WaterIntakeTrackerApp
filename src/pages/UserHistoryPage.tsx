import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal";
import HistoryList from "../components/HistoryList";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import * as api from "../api/server";
import { errorMessage } from "../api/server";
import type { DayGroup } from "../types";
import { ErrorBanner, Reveal, Skeleton, formatMl } from "../components/ui";

export default function UserHistoryPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [groups, setGroups] = useState<DayGroup[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ id: string; ml: number } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      setGroups(await api.getHistory(token));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => {
    if (!groups) return { entries: 0, total: 0, days: 0 };
    return {
      entries: groups.reduce((n, g) => n + g.entries.length, 0),
      total: groups.reduce((n, g) => n + g.totalMl, 0),
      days: groups.length,
    };
  }, [groups]);

  const confirmDelete = async () => {
    if (!pending) return;
    setDeleting(true);
    try {
      await api.deleteEntry(token, pending.id);
      toast.push("success", "Entry deleted", `${pending.ml.toLocaleString("en-US")} ml removed from your log.`);
      setPending(null);
      await load();
    } catch (err) {
      toast.push("error", "Couldn't delete entry", errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 lg:py-10">
      <div className="anim-fade-up">
        <p className="text-[11.5px] font-extrabold tracking-[0.2em] text-tide uppercase">Your logbook</p>
        <div className="mt-1.5 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-[34px] leading-tight font-black text-ink">History</h1>
          {groups && groups.length > 0 && (
            <p className="text-sm font-bold text-ocean/65 tabular-nums">
              {totals.entries} entries · {totals.days} {totals.days === 1 ? "day" : "days"} · {formatMl(totals.total)} all-time
            </p>
          )}
        </div>
      </div>

      <div className="mt-7">
        {error && (
          <div className="mb-5 space-y-3">
            <ErrorBanner message={error} />
            <button className="btn-ghost btn-sm" onClick={() => void load()}>Try again</button>
          </div>
        )}

        {loading && !groups ? (
          <div className="space-y-4">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        ) : groups ? (
          <Reveal>
            <HistoryList
              groups={groups}
              onDelete={(id, ml) => setPending({ id, ml })}
              emptyAction={
                <Link to="/dashboard" className="btn-primary">
                  Log your first glass
                </Link>
              }
            />
          </Reveal>
        ) : null}
      </div>

      <ConfirmModal
        open={pending !== null}
        title="Delete this entry?"
        message={`This removes the ${pending ? pending.ml.toLocaleString("en-US") : ""} ml entry from your log. This can't be undone.`}
        confirmLabel="Delete entry"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => setPending(null)}
      />
    </div>
  );
}
