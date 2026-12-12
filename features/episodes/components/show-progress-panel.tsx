"use client";

import Link from "next/link";
import { Check, ChevronRight, CircleCheckBig, ListChecks, LogIn, MoreHorizontal, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsInLibrary } from "@/features/lists/hooks";
import { useEpisodeTracker } from "../hooks";
import { formatAirDate, formatEpisodeCode, parseEpisodeKey, showEpisodes, type ProgressSummary } from "../types";
import { ProgressRing, SeasonSegmentBar } from "./progress-visuals";

const CARD = "rounded-2xl border border-border/60 bg-linear-to-br from-primary/8 via-card/50 to-card/50 p-5 sm:p-6";

/** Episode progress on the show page: overall ring, a bar per season, and the next episode one tap away. */
export function ShowProgressPanel({ tvId }: { tvId: number }) {
  const tracker = useEpisodeTracker(tvId);
  const inWatchedList = useIsInLibrary("WATCHED", tvId, "TV");
  const { state, summary } = tracker;

  if (tracker.isLoading) return <PanelSkeleton />;

  if (!tracker.signedIn) {
    return (
      <section className={CARD} aria-labelledby="progress-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <ListChecks className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="progress-heading" className="text-base font-semibold">Track this show episode by episode</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Check off episodes and whole seasons, see what&apos;s next, and count real watch time.
            </p>
          </div>
          <Button asChild className="self-start sm:self-center">
            <Link href="/login">
              <LogIn /> Sign in to track
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  // Signed in but the request failed: the season list still works, so stay quiet.
  if (!state || !summary) return null;

  if (summary.airedTotal === 0) {
    return (
      <section className={CARD}>
        <h2 className="text-sm font-semibold text-primary">Your progress</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {state.nextAirDate ? `Premieres ${formatAirDate(state.nextAirDate)}.` : "No episodes have aired yet."}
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

  return (
    <section className={CARD} aria-labelledby="progress-heading">
      <div className="flex items-center gap-4">
        <ProgressRing percent={summary.percent} size={68} stroke={6}>
          {summary.complete ? (
            <Check className="size-6 text-primary" strokeWidth={3} />
          ) : (
            <span className="text-sm font-semibold tabular-nums">{summary.percent}%</span>
          )}
        </ProgressRing>

        <div className="min-w-0 flex-1">
          <h2 id="progress-heading" className="text-xs font-semibold text-primary">Your progress</h2>
          <p className="mt-1 truncate text-lg font-semibold tracking-tight sm:text-xl">{headline}</p>
          <p className="truncate text-xs text-muted-foreground sm:text-sm">{detail}</p>
        </div>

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

      <SeasonSegmentBar seasons={summary.seasons} tvId={tvId} className="mt-5" />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {summary.next ? (
          <>
            <Button
              size="sm"
              onClick={() => tracker.mark([summary.next!], true)}
              className="gap-2"
            >
              <Check strokeWidth={3} />
              {summary.started ? "Watched" : "Start with"}{" "}
              <span className="font-mono text-xs tabular-nums">{formatEpisodeCode(summary.next)}</span>
            </Button>
            <Button asChild size="sm" variant="ghost" className="text-muted-foreground">
              <Link href={`/tv/${tvId}/season/${summary.next.season}#episode-${summary.next.episode}`}>
                Open season {summary.next.season} <ChevronRight />
              </Link>
            </Button>
            {!summary.started && (
              <Button size="sm" variant="outline" onClick={markAll} className="sm:ml-auto">
                <CircleCheckBig /> I&apos;ve seen it all
              </Button>
            )}
          </>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="size-4 text-primary" />
            {state.nextAirDate
              ? `New episode on ${formatAirDate(state.nextAirDate)}`
              : "Every episode watched. Nice run."}
          </p>
        )}
      </div>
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
    detail: `${left} to go · ${seasonsDone} of ${seasons.length} ${seasons.length === 1 ? "season" : "seasons"} done`,
  };
}

function PanelSkeleton() {
  return (
    <div className={CARD}>
      <div className="flex items-center gap-4">
        <Skeleton className="size-17 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3 w-36" />
        </div>
      </div>
      <Skeleton className="mt-5 h-2 w-full rounded-full" />
      <Skeleton className="mt-4 h-8 w-40 rounded-full" />
    </div>
  );
}
