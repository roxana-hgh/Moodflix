import { ArrowDownRight, ArrowUpRight, CalendarCheck, Clock, Film, Minus, Sparkles, Tv, type LucideIcon } from "lucide-react";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ChartDatum, WatchedStats } from "@/features/lists/types";

/** Last 12 months as tiny columns, current month on the right. */
function MiniBars({ data }: { data: ChartDatum[] }) {
  const max = Math.max(...data.map((d) => d.value));
  if (max === 0) return null;

  return (
    <div className="hidden h-9 w-24 shrink-0 items-end gap-0.5 sm:flex" title="Hours per month, last 12 months" aria-hidden>
      {data.map((d, i) => (
        <span
          key={d.label}
          className={cn(
            "animate-grow-y min-w-0 flex-1 rounded-[2px]",
            i === data.length - 1 ? "bg-primary" : d.value > 0 ? "bg-primary/35" : "bg-foreground/10",
          )}
          style={{ height: `${Math.max(d.value / max, 0.08) * 100}%`, animationDelay: `${i * 25}ms` }}
        />
      ))}
    </div>
  );
}

function Label({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Icon className="size-3.5 shrink-0 text-primary/80" aria-hidden />
      <span className="truncate">{children}</span>
    </dt>
  );
}

function Stat({
  icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 bg-surface px-4 py-3.5 transition-colors duration-150 hover:bg-surface-line/40">
      <Label icon={icon}>{label}</Label>
      <dd className="contents">
        <span className="truncate text-xl font-semibold leading-tight tracking-[-0.02em] tabular-nums">{value}</span>
        <span className="truncate text-xs text-muted-foreground">{hint}</span>
      </dd>
    </div>
  );
}

function MonthDelta({ diff }: { diff: number }) {
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
  const text = diff === 0 ? "Same as last month" : `${Math.abs(diff)} ${diff > 0 ? "more" : "fewer"} than last month`;

  return (
    <span className={cn("flex items-center gap-0.5", diff > 0 && "text-emerald-400", diff < 0 && "text-rose-400")}>
      <Icon className="size-3.5 shrink-0" />
      <span className="truncate">{text}</span>
    </span>
  );
}

/** Compact summary under the profile header: watch time first, then four figures. */
export function WatchedStatsSection({ stats, monthlyHours }: { stats: WatchedStats; monthlyHours: ChartDatum[] }) {
  if (stats.total === 0 && stats.episodes === 0) return null;

  const { totalMinutes, movieMinutes, tvMinutes } = stats;
  const moviePercent = totalMinutes ? Math.round((movieMinutes / totalMinutes) * 100) : 0;
  const topGenreCount = stats.genres.all[0]?.count;
  const topGenreShare = topGenreCount ? Math.round((topGenreCount / stats.total) * 100) : null;

  return (
    <section aria-label="Watching summary">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-surface-line bg-surface-line md:grid-cols-4 lg:grid-cols-[minmax(0,1.7fr)_repeat(4,minmax(0,1fr))]">
        <div className="col-span-2 flex min-w-0 flex-col gap-1.5 bg-surface px-4 py-3.5 md:col-span-4 lg:col-span-1">
          <Label icon={Clock}>Time watched</Label>
          <dd className="contents">
            <span className="flex items-end justify-between gap-4">
              <span className="truncate text-xl font-semibold leading-tight tracking-[-0.02em] sm:text-2xl">
                {totalMinutes ? formatDuration(totalMinutes) : "0 hours"}
              </span>
              <MiniBars data={monthlyHours} />
            </span>
            {totalMinutes > 0 && (
              <span className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex h-1 w-20 shrink-0 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                  {movieMinutes > 0 && <span className="animate-grow-x bg-primary" style={{ flexGrow: movieMinutes }} />}
                  {tvMinutes > 0 && <span className="animate-grow-x bg-chart-secondary" style={{ flexGrow: tvMinutes }} />}
                </span>
                <span className="truncate">
                  Movies {moviePercent}%, TV {100 - moviePercent}%
                </span>
              </span>
            )}
          </dd>
        </div>

        <Stat
          icon={Film}
          label="Titles watched"
          value={stats.total}
          hint={`${stats.movies} ${stats.movies === 1 ? "movie" : "movies"}, ${stats.shows} ${stats.shows === 1 ? "show" : "shows"}`}
        />
        <Stat
          icon={CalendarCheck}
          label="This month"
          value={stats.thisMonth}
          hint={<MonthDelta diff={stats.thisMonth - stats.lastMonth} />}
        />
        <Stat
          icon={Tv}
          label="Episodes"
          value={stats.episodes.toLocaleString("en-US")}
          hint={
            stats.showsInProgress
              ? `${stats.showsInProgress} ${stats.showsInProgress === 1 ? "show" : "shows"} in progress`
              : stats.episodes
                ? `${stats.episodesThisMonth} this month`
                : "Tick episodes on a show page"
          }
        />
        <Stat
          icon={Sparkles}
          label="Top genre"
          value={stats.topGenre ?? "None yet"}
          hint={topGenreShare ? `${topGenreShare}% of your titles` : "Watch a few titles"}
        />
      </dl>
    </section>
  );
}
