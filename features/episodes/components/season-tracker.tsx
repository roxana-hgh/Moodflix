"use client";

import { Check, CircleCheckBig, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEpisodeTracker } from "../hooks";
import { formatEpisodeCode, seasonEpisodes } from "../types";

/** Sticky bar on the season page: season progress and the whole-season toggle. */
export function SeasonTracker({ tvId, seasonNumber, seasonName }: { tvId: number; seasonNumber: number; seasonName: string }) {
  const tracker = useEpisodeTracker(tvId);
  const progress = tracker.summary?.seasons.find((s) => s.season === seasonNumber);
  const aired = progress?.aired ?? 0;
  const watched = progress?.watched ?? 0;
  const complete = aired > 0 && watched === aired;
  const percent = aired ? (watched / aired) * 100 : 0;
  const next = tracker.summary?.next;

  if (tracker.signedIn && tracker.state && aired === 0) return null;

  function toggleSeason() {
    const episodes = tracker.state ? seasonEpisodes(tracker.state.aired, seasonNumber) : [];
    tracker.mark(episodes, !complete, {
      message: complete ? `${seasonName} unmarked` : `${seasonName} marked as watched`,
    });
  }

  return (
    <div className="sticky top-[calc(var(--header-height)+0.5rem)] z-10 mb-5 rounded-2xl border border-border/60 bg-background/80 p-3 pl-4 shadow-sm backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="font-medium">
              {!tracker.signedIn ? (
                "Track your progress"
              ) : complete ? (
                <span className="flex items-center gap-1 text-primary">
                  <Check className="size-3.5" strokeWidth={3} /> Season complete
                </span>
              ) : (
                <>
                  <span className="tabular-nums">{watched}</span>
                  <span className="text-muted-foreground"> of {aired} watched</span>
                </>
              )}
            </span>
            {next && next.season === seasonNumber && !complete && (
              <span className="truncate text-muted-foreground">
                Up next <span className="font-mono tabular-nums text-foreground">{formatEpisodeCode(next)}</span>
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-primary/15">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <Button
          size="sm"
          variant={complete ? "outline" : "default"}
          onClick={toggleSeason}
          disabled={tracker.isLoading}
          className="shrink-0"
        >
          {complete ? <RotateCcw /> : <CircleCheckBig />}
          <span className="hidden min-[400px]:inline">{complete ? "Unmark season" : "Mark season"}</span>
        </Button>
      </div>
    </div>
  );
}
