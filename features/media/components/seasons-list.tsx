"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { EpisodeCheckButton } from "@/features/episodes/components/episode-check-button";
import { useEpisodeTracker } from "@/features/episodes/hooks";
import { seasonEpisodes } from "@/features/episodes/types";
import { tmdbImageUrl } from "@/lib/image";
import { cn } from "@/lib/utils";
import type { SeasonSummary } from "../types";

const PREVIEW_COUNT = 6;

export function SeasonsList({ tvId, seasons }: { tvId: number; seasons: SeasonSummary[] }) {
  const [expanded, setExpanded] = useState(false);
  const tracker = useEpisodeTracker(tvId);
  if (seasons.length === 0) return null;

  const visible = expanded ? seasons : seasons.slice(0, PREVIEW_COUNT);
  const hasMore = seasons.length > PREVIEW_COUNT;

  return (
    <div className="rounded-2xl border border-border/60 bg-card/50 p-5 sm:p-6">
      <h2 className="mb-4 text-sm font-semibold text-primary">Seasons ({seasons.length})</h2>

      <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {visible.map((season) => {
          const progress = tracker.summary?.seasons.find((s) => s.season === season.seasonNumber);
          const aired = progress?.aired ?? 0;
          const watched = progress?.watched ?? 0;
          const complete = aired > 0 && watched === aired;
          const canToggle = !tracker.signedIn || aired > 0;

          function toggleSeason() {
            const episodes = tracker.state ? seasonEpisodes(tracker.state.aired, season.seasonNumber) : [];
            tracker.mark(episodes, !complete, {
              message: complete ? `${season.name} unmarked` : `${season.name} marked as watched`,
            });
          }

          return (
            <div key={season.id} className="group relative flex flex-col gap-2">
              <Link href={`/tv/${tvId}/season/${season.seasonNumber}`} className="flex flex-col gap-2 outline-none">
                <div
                  className={cn(
                    "relative aspect-[2/3] overflow-hidden rounded-lg bg-muted ring-offset-2 ring-offset-background transition-shadow group-focus-within:ring-2 group-focus-within:ring-ring/50",
                    complete && "ring-2 ring-primary/70",
                  )}
                >
                  {season.posterPath && (
                    <Image
                      src={tmdbImageUrl(season.posterPath, "w342")}
                      alt={season.name}
                      fill
                      className={cn("object-cover transition-[filter] duration-300", complete && "brightness-[.6]")}
                    />
                  )}
                  {complete && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                        <Check className="size-5" strokeWidth={3} />
                      </span>
                    </span>
                  )}
                  {watched > 0 && !complete && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-background/60">
                      <span
                        className="block h-full bg-primary transition-[width] duration-500"
                        style={{ width: `${(watched / aired) * 100}%` }}
                      />
                    </span>
                  )}
                </div>
                <div className="px-1 text-xs">
                  <p className="truncate font-medium text-foreground">{season.name}</p>
                  <p className={cn("text-muted-foreground", watched > 0 && "text-primary")}>
                    {watched > 0 ? `${watched}/${aired} watched` : `${season.episodeCount} episodes`}
                  </p>
                </div>
              </Link>

              {canToggle && !complete && (
                <EpisodeCheckButton
                  size="sm"
                  checked={false}
                  label={`Mark ${season.name} as watched`}
                  onToggle={toggleSeason}
                  className="absolute top-1.5 right-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                />
              )}
              {complete && (
                <EpisodeCheckButton
                  size="sm"
                  checked
                  label={`Unmark ${season.name}`}
                  onToggle={toggleSeason}
                  className="absolute top-1.5 right-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                />
              )}
            </div>
          );
        })}
      </div>

      {hasMore && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-4 flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          {expanded ? "Show less" : `Show all ${seasons.length} seasons`}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}
