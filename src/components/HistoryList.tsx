import type { ReactNode } from "react";
import type { DayGroup } from "../types";
import ProgressBar from "./ProgressBar";
import { EmptyState, IconDroplet, IconTrash, IconWaves, Reveal, formatDayLabel, formatMl, formatTime } from "./ui";

export default function HistoryList({
  groups,
  readOnly = false,
  onDelete,
  emptyAction,
}: {
  groups: DayGroup[];
  readOnly?: boolean;
  onDelete?: (entryId: string, amountMl: number) => void;
  emptyAction?: ReactNode;
}) {
  if (groups.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={<IconWaves className="h-7 w-7" />}
          title="No entries yet"
          body="Log your first glass of water and it will show up here, grouped day by day."
          action={emptyAction}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((group, gi) => {
        const pct = group.goalMl > 0 ? Math.round((group.totalMl / group.goalMl) * 100) : 0;
        return (
          <Reveal key={group.date} delay={Math.min(gi, 4) * 70}>
            <section className="card card-hover p-5" aria-label={`${formatDayLabel(group.date)} — ${formatMl(group.totalMl)}`}>
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">{formatDayLabel(group.date)}</h3>
                  <p className="mt-0.5 text-xs font-bold text-ocean/55">
                    {group.entries.length} {group.entries.length === 1 ? "entry" : "entries"} · {pct}% of goal
                  </p>
                </div>
                <p className="font-display text-[22px] leading-none font-black text-tide tabular-nums">
                  {formatMl(group.totalMl)}
                </p>
              </div>

              <ProgressBar value={group.totalMl} max={group.goalMl} className="mt-3.5" />

              <ul className="mt-4 divide-y divide-line/60">
                {group.entries.map((entry) => (
                  <li key={entry.id} className="group flex items-center gap-3.5 py-2.5">
                    <span className="w-16 shrink-0 text-xs font-extrabold text-ocean/55 tabular-nums">
                      {formatTime(entry.loggedAt)}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-seafoam/55 text-tide">
                      <IconDroplet className="h-4 w-4" />
                    </span>
                    <span className="text-[15px] font-extrabold text-ink tabular-nums">{formatMl(entry.amountMl)}</span>
                    {!readOnly && onDelete && (
                      <button
                        className="ml-auto cursor-pointer rounded-full p-2 text-ocean/35 transition-all duration-150 hover:bg-coral/10 hover:text-coral active:scale-90"
                        onClick={() => onDelete(entry.id, entry.amountMl)}
                        aria-label={`Delete ${entry.amountMl} ml entry`}
                        title="Delete entry"
                      >
                        <IconTrash className="h-4.5 w-4.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        );
      })}
    </div>
  );
}
