import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal";
import ProgressBar from "../components/ProgressBar";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import * as api from "../api/server";
import { errorMessage } from "../api/server";
import type { AdminUserRow } from "../types";
import {
  ErrorBanner,
  IconEye,
  IconTrash,
  IconUsers,
  Reveal,
  RoleBadge,
  Skeleton,
  avatarTone,
  formatMl,
  initials,
} from "../components/ui";

export default function AdminUsersPage() {
  const { user: me, token } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState<AdminUserRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<AdminUserRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      setRows(await api.listUsers(token));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmDelete = async () => {
    if (!pending) return;
    setDeleting(true);
    try {
      await api.deleteUser(token, pending.id);
      toast.push("success", "Member deleted", `${pending.name}'s account and intake logs were removed.`);
      setPending(null);
      await load();
    } catch (err) {
      toast.push("error", "Couldn't delete member", errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:py-10">
      <div className="anim-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-extrabold tracking-[0.2em] text-tide uppercase">Admin console</p>
          <h1 className="font-display mt-1.5 text-[34px] leading-tight font-black text-ink">Members</h1>
        </div>
        {rows && (
          <span className="rounded-full border border-line bg-mist px-4 py-1.5 text-sm font-extrabold text-ocean tabular-nums">
            {rows.length} {rows.length === 1 ? "account" : "accounts"}
          </span>
        )}
      </div>

      <div className="mt-7">
        {error && (
          <div className="mb-5 space-y-3">
            <ErrorBanner message={error} />
            <button className="btn-ghost btn-sm" onClick={() => void load()}>Try again</button>
          </div>
        )}

        {loading && !rows ? (
          <div className="card space-y-3 p-6">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : rows && rows.length === 0 ? (
          <div className="card p-10 text-center">
            <IconUsers className="mx-auto h-8 w-8 text-ocean/40" />
            <p className="mt-3 font-display text-lg font-bold text-ink">No members yet</p>
            <p className="mt-1 text-sm font-medium text-ocean/70">Accounts will appear here once people register.</p>
          </div>
        ) : rows ? (
          <Reveal>
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse">
                  <thead>
                    <tr className="bg-seafoam/30">
                      <th className="tbl-head">Member</th>
                      <th className="tbl-head">Role</th>
                      <th className="tbl-head">Daily goal</th>
                      <th className="tbl-head">Today</th>
                      <th className="tbl-head text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const isSelf = row.id === me?.id;
                      return (
                        <tr key={row.id} className="group transition-colors hover:bg-seafoam/25">
                          <td className="tbl-cell">
                            <div className="flex items-center gap-3">
                              <span
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold shadow-sm ${avatarTone(row.name)}`}
                              >
                                {initials(row.name)}
                              </span>
                              <div className="leading-tight">
                                <p className="font-extrabold text-ink">
                                  {row.name}
                                  {isSelf && <span className="ml-2 text-[10.5px] font-extrabold tracking-wider text-tide uppercase">· you</span>}
                                </p>
                                <p className="mt-0.5 text-xs font-semibold text-ocean/60">{row.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="tbl-cell"><RoleBadge role={row.role} /></td>
                          <td className="tbl-cell">
                            <p className="text-sm font-extrabold text-ink tabular-nums">{formatMl(row.goalMl)}</p>
                            <p className={`mt-0.5 text-[10.5px] font-extrabold tracking-wide uppercase ${row.goalIsCustom ? "text-sun" : "text-ocean/45"}`}>
                              {row.goalIsCustom ? "personal override" : "global default"}
                            </p>
                          </td>
                          <td className="tbl-cell">
                            <div className="w-32">
                              <p className="text-sm font-extrabold text-ink tabular-nums">{formatMl(row.todayTotalMl)}</p>
                              <ProgressBar value={row.todayTotalMl} max={row.goalMl} className="mt-1.5 h-1.5" />
                            </div>
                          </td>
                          <td className="tbl-cell">
                            <div className="flex items-center justify-end gap-2">
                              <Link to={`/admin/users/${row.id}/history`} className="btn-ghost btn-sm">
                                <IconEye className="h-4 w-4" />
                                History
                              </Link>
                              {isSelf ? (
                                <span
                                  className="cursor-not-allowed rounded-full border border-line px-3.5 py-2 text-[12px] font-bold text-ocean/40"
                                  title="Admins cannot delete their own account"
                                >
                                  Protected
                                </span>
                              ) : (
                                <button className="btn-danger-ghost btn-sm" onClick={() => setPending(row)}>
                                  <IconTrash className="h-4 w-4" />
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>
        ) : null}
      </div>

      <ConfirmModal
        open={pending !== null}
        title={`Delete ${pending?.name ?? "member"}?`}
        message={`Their account and all ${pending?.logCount ?? 0} intake logs will be permanently removed. This can't be undone.`}
        confirmLabel="Delete member"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => setPending(null)}
      />
    </div>
  );
}
