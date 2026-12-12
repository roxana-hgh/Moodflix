"use client";

import { Check, CircleCheckBig, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEpisodeTracker } from "../hooks";
import { formatEpisodeCode, seasonEpisodes } from "../types";
import { ProgressRing } from "./progress-visuals";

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
    <div className="sticky top-[calc(var(--header-height)+0.5rem)] z-10 mb-5 glass rounded-2xl p-2.5 pl-3">
      <div className="flex items-center gap-3">
        <ProgressRing percent={percent} size={40} stroke={2.5}>
          {complete ? (
            <Check className="size-4 text-primary" strokeWidth={3} />
          ) : (
            <span className="text-[10px] font-semibold tabular-nums">{Math.round(percent)}%</span>
          )}
        </ProgressRing>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {!tracker.signedIn ? (
              "Track your progress"
            ) : complete ? (
              <span className="text-primary">Season complete</span>
            ) : (
              <>
                <span className="tabular-nums">{watched}</span>
                <span className="text-muted-foreground"> of {aired} episodes watched</span>
              </>
            )}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {next && next.season === seasonNumber && !complete ? (
              <>
                Up next <span className="font-mono tabular-nums text-foreground">{formatEpisodeCode(next)}</span>
              </>
            ) : (
              seasonName
            )}
          </p>
        </div>

        <Button
          size="sm"
          variant={complete ? "outline" : "default"}
          onClick={toggleSeason}
          disabled={tracker.isLoading}
          className="shrink-0 rounded-full transition-transform duration-100 active:scale-[0.97]"
        >
          {complete ? <RotateCcw /> : <CircleCheckBig />}
          <span className="hidden min-[400px]:inline">{complete ? "Unmark season" : "Mark season"}</span>
        </Button>
      </div>
    </div>
  );
}
