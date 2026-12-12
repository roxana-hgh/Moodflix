"use client";

import Link from "next/link";
import { CalendarClock, Check, CircleCheckBig, ListChecks, LogIn, MoreHorizontal, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useIsInLibrary } from "@/features/lists/hooks";
import { useEpisodeTracker } from "../hooks";
import { formatAirDate, formatEpisodeCode, parseEpisodeKey, showEpisodes, type ProgressSummary } from "../types";
import { ProgressRing, SeasonSegmentBar } from "./progress-visuals";

const CARD = "surface rounded-2xl p-4 sm:px-5";

/** Episode progress on the show page: one compact row with the ring, the next episode and a bar per season. */
export function ShowProgressPanel({ tvId }: { tvId: number }) {
  const tracker = useEpisodeTracker(tvId);
  const inWatchedList = useIsInLibrary("WATCHED", tvId, "TV");
  const { state, summary } = tracker;

  if (tracker.isLoading) return <PanelSkeleton />;

  if (!tracker.signedIn) {
    return (
      <section className={cn(CARD, "flex items-center gap-3.5")} aria-labelledby="progress-heading">
        <ProgressRing percent={0} size={40} stroke={2.5}>
          <ListChecks className="size-4 text-primary" />
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <h2 id="progress-heading" className="truncate text-sm font-medium">Track this show episode by episode</h2>
          <p className="truncate text-xs text-muted-foreground">See what&apos;s next and count real watch time.</p>
        </div>
        <Button asChild size="sm" variant="secondary" className="shrink-0 rounded-full">
          <Link href="/login">
            <LogIn /> Sign in
          </Link>
        </Button>
      </section>
    );
  }

  // Signed in but the request failed: the season list still works, so stay quiet.
  if (!state || !summary) return null;

  if (summary.airedTotal === 0) {
    return (
      <section className={cn(CARD, "flex items-center gap-3.5")}>
        <ProgressRing percent={0} size={40} stroke={2.5}>
          <CalendarClock className="size-4 text-primary" />
        </ProgressRing>
        <p className="text-sm font-medium">
          {state.nextAirDate ? `Premieres ${formatAirDate(state.nextAirDate)}` : "No episodes have aired yet"}
        </p>
      </section>
    );
  }

  const allEpisodes = showEpisodes(state.aired);
  const markAll = () =>
    tracker.mark(allEpisodes, true, { message: `Marked all ${summary.airedTotal} episodes as watched` });
  const clearAll = () =>
    tracker.mark(state.watched.map(parseEpisodeKey), false, { message: "Progress cleared" });
  const { headline, detail } = describe(summary, state.nextAirDate, inWatchedList);
  const next = summary.next;

  return (
    <section className={CARD} aria-labelledby="progress-heading">
      <div className="flex items-center gap-3.5">
        <ProgressRing percent={summary.percent} size={44} stroke={2.5}>
          {summary.complete ? (
            <Check className="size-4 text-primary" strokeWidth={3} />
          ) : (
            <span className="text-[11px] font-semibold tabular-nums">{summary.percent}%</span>
          )}
        </ProgressRing>

        <div className="min-w-0 flex-1">
          <h2 id="progress-heading" className="truncate text-sm font-medium">{headline}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {!next && state.nextAirDate ? `New episode on ${formatAirDate(state.nextAirDate)}` : detail}
          </p>
        </div>

        {next && (
          <div className="flex shrink-0 items-center rounded-full border border-surface-line bg-background/60 p-1 pl-3.5">
            <Link
              href={`/tv/${tvId}/season/${next.season}#episode-${next.episode}`}
              className="mr-2 flex items-baseline gap-1.5 rounded-sm text-xs outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              <span className="hidden text-muted-foreground sm:inline">{summary.started ? "Up next" : "Start"}</span>
              <span className="font-mono text-sm font-semibold tabular-nums">{formatEpisodeCode(next)}</span>
            </Link>
            <button
              type="button"
              onClick={() => tracker.mark([next], true)}
              aria-label={`Mark ${formatEpisodeCode(next)} as watched`}
              title="Mark watched"
              className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none transition-transform duration-100 hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-95 motion-reduce:transition-none"
            >
              <Check className="size-4" strokeWidth={3} />
            </button>
          </div>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="shrink-0 rounded-full" aria-label="Progress options">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem disabled={summary.complete} onSelect={markAll}>
              <CircleCheckBig /> Mark every episode watched
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" disabled={!summary.started} onSelect={clearAll}>
              <RotateCcw /> Clear progress
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <SeasonSegmentBar seasons={summary.seasons} tvId={tvId} className="mt-3" />
    </section>
  );
}

function describe(summary: ProgressSummary, nextAirDate: string | null, inWatchedList: boolean) {
  const seasons = summary.seasons.filter((s) => s.season > 0 && s.aired > 0);
  const seasonsDone = seasons.filter((s) => s.watched === s.aired).length;

  if (summary.complete) {
    return nextAirDate
      ? { headline: "All caught up", detail: `${summary.airedTotal} episodes watched so far` }
      : { headline: "Finished", detail: `All ${summary.airedTotal} episodes watched` };
  }
  if (!summary.started) {
    return {
      headline: "Not started",
      detail: inWatchedList
        ? "It's in your Watched list. Tick episodes to track them."
        : `${summary.airedTotal} episodes across ${seasons.length} ${seasons.length === 1 ? "season" : "seasons"}`,
    };
  }
  const left = summary.airedTotal - summary.watchedTotal;
  return {
    headline: `${summary.watchedTotal} of ${summary.airedTotal} episodes`,
    detail: `${left} to go, ${seasonsDone} of ${seasons.length} ${seasons.length === 1 ? "season" : "seasons"} done`,
  };
}

function PanelSkeleton() {
  return (
    <div className={CARD}>
      <div className="flex items-center gap-3.5">
        <Skeleton className="size-11 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>
      <Skeleton className="mt-4 h-2 w-full rounded-full" />
    </div>
  );
}
