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
    <section aria-labelledby="seasons-heading" className="surface rounded-2xl p-5 sm:p-6">
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <h2 id="seasons-heading" className="text-lg font-semibold tracking-[-0.01em]">
          Seasons <span className="text-sm font-normal text-muted-foreground tabular-nums">{seasons.length}</span>
        </h2>
        {hasMore && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="flex items-center gap-1 rounded-sm text-xs font-medium text-primary outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {expanded ? "Show less" : `Show all ${seasons.length}`}
            <ChevronDown
              className={cn("size-3.5 transition-transform duration-300 motion-reduce:transition-none", expanded && "rotate-180")}
            />
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4 md:grid-cols-5 lg:grid-cols-6">
        {visible.map((season) => {
          const progress = tracker.summary?.seasons.find((s) => s.season === season.seasonNumber);
          const aired = progress?.aired ?? 0;
          const watched = progress?.watched ?? 0;
          const complete = aired > 0 && watched === aired;
          const started = watched > 0;
          const canToggle = !tracker.signedIn || aired > 0;

          function toggleSeason() {
            const episodes = tracker.state ? seasonEpisodes(tracker.state.aired, season.seasonNumber) : [];
            tracker.mark(episodes, !complete, {
              message: complete ? `${season.name} unmarked` : `${season.name} marked as watched`,
            });
          }

          return (
            <div key={season.id} className="group relative">
              <Link
                href={`/tv/${tvId}/season/${season.seasonNumber}`}
                className="block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div
                  className={cn(
                    "relative aspect-[2/3] overflow-hidden rounded-2xl bg-muted ring-1 ring-border/40 transition-transform duration-200 ease-out group-hover:-translate-y-0.5 motion-reduce:transition-none",
                    complete && "ring-2 ring-primary/70",
                  )}
                >
                  {season.posterPath && (
                    <Image
                      src={tmdbImageUrl(season.posterPath, "w342")}
                      alt={season.name}
                      fill
                      sizes="(min-width: 1024px) 160px, (min-width: 640px) 22vw, 30vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  )}

                  <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 via-black/60 to-transparent px-2.5 pt-10 pb-2.5">
                    <p className="truncate text-xs font-semibold text-white">{season.name}</p>
                    <p className={cn("mt-0.5 text-[11px] tabular-nums", started ? "text-primary" : "text-white/60")}>
                      {complete
                        ? "Watched"
                        : started
                          ? `${watched} of ${aired}`
                          : `${season.episodeCount} ${season.episodeCount === 1 ? "episode" : "episodes"}`}
                    </p>
                    {started && (
                      <span className="mt-1.5 block h-[3px] overflow-hidden rounded-full bg-white/20" aria-hidden>
                        <span
                          className="block h-full w-full origin-left rounded-full bg-primary transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                          style={{ transform: `scaleX(${watched / aired})` }}
                        />
                      </span>
                    )}
                  </div>

                  {complete && (
                    <span className="absolute top-2 left-2 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                  )}
                </div>
              </Link>

              {canToggle && (
                <EpisodeCheckButton
                  size="sm"
                  checked={complete}
                  label={complete ? `Unmark ${season.name}` : `Mark ${season.name} as watched`}
                  onToggle={toggleSeason}
                  className={cn(
                    "absolute top-2 right-2 opacity-0 transition-[opacity,transform,background-color,border-color,color] group-hover:opacity-100 focus-visible:opacity-100",
                    !complete && "pointer-coarse:opacity-100",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
