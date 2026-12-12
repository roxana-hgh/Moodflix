"use client";

import Image from "next/image";
import { CalendarClock, Check, CheckCheck, Clock, Star } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { EpisodeCheckButton } from "@/features/episodes/components/episode-check-button";
import { isAiredOn, useEpisodeTracker, useToday } from "@/features/episodes/hooks";
import { episodesUpTo, formatAirDate, formatEpisodeCode } from "@/features/episodes/types";
import { tmdbImageUrl } from "@/lib/image";
import { cn } from "@/lib/utils";
import type { EpisodeSummary } from "../types";

interface EpisodeAccordionProps {
  tvId: number;
  seasonNumber: number;
  episodes: EpisodeSummary[];
}

export function EpisodeAccordion({ tvId, seasonNumber, episodes }: EpisodeAccordionProps) {
  const tracker = useEpisodeTracker(tvId);
  const today = useToday();
  const next = tracker.summary?.next;

  return (
    <Accordion type="single" collapsible className="flex flex-col gap-2">
      {episodes.map((ep) => {
        const ref = { season: seasonNumber, episode: ep.episodeNumber };
        const code = formatEpisodeCode(ref);
        const watched = tracker.isWatched(seasonNumber, ep.episodeNumber);
        const aired = isAiredOn(ep.airDate, today);
        const isNext = next?.season === seasonNumber && next.episode === ep.episodeNumber;

        return (
          <AccordionItem
            key={ep.id}
            id={`episode-${ep.episodeNumber}`}
            value={String(ep.id)}
            className={cn(
              "scroll-mt-44 rounded-xl border border-border/60 bg-card/50 px-3 transition-colors duration-300",
              watched && "border-primary/25 bg-primary/[0.04]",
              isNext && "border-primary/50",
            )}
          >
            <div className="flex items-center gap-3">
              <EpisodeCheckButton
                checked={watched}
                disabled={!aired}
                label={!aired ? `${code} hasn't aired yet` : watched ? `Mark ${code} as unwatched` : `Mark ${code} as watched`}
                onToggle={() => tracker.mark([ref], !watched)}
              />

              <div className="min-w-0 flex-1">
                <AccordionTrigger className="gap-3 py-3 hover:no-underline [&>svg]:shrink-0">
                  <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {ep.stillPath && (
                      <Image
                        src={tmdbImageUrl(ep.stillPath)}
                        alt=""
                        fill
                        sizes="96px"
                        className={cn(
                          "object-cover transition-[filter] duration-300",
                          watched && "brightness-50 grayscale-[.4]",
                          !aired && "opacity-50",
                        )}
                      />
                    )}
                    {watched && (
                      <span className="absolute inset-0 flex items-center justify-center text-primary-foreground">
                        <span className="flex size-6 items-center justify-center rounded-full bg-primary">
                          <Check className="size-3.5" strokeWidth={3} />
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col items-start text-left">
                    <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      Episode {ep.episodeNumber}
                      {isNext && (
                        <span className="rounded-full bg-primary/15 px-1.5 py-px text-[10px] font-semibold text-primary">
                          Up next
                        </span>
                      )}
                    </span>
                    <span className={cn("text-sm font-medium", watched && "text-muted-foreground")}>{ep.name}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      {!aired && ep.airDate ? (
                        <span className="flex items-center gap-1 text-primary">
                          <CalendarClock className="h-3 w-3" /> Airs {formatAirDate(ep.airDate)}
                        </span>
                      ) : (
                        ep.airDate && <span>{new Date(ep.airDate).toLocaleDateString()}</span>
                      )}
                      {ep.runtime && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {ep.runtime}m
                        </span>
                      )}
                      {ep.voteAverage > 0 && (
                        <span className="flex items-center gap-1">
                          <Star className="h-3 w-3 fill-primary text-primary" /> {ep.voteAverage.toFixed(1)}
                        </span>
                      )}
                    </span>
                  </div>
                </AccordionTrigger>
              </div>
            </div>

            <AccordionContent className="pb-4 pl-12 text-sm text-muted-foreground">
              <p>{ep.overview || "No overview available."}</p>
              {aired && seasonNumber > 0 && (ep.episodeNumber > 1 || seasonNumber > 1) && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() =>
                    tracker.mark(tracker.state ? episodesUpTo(tracker.state.aired, ref) : [ref], true, {
                      message: `Marked everything up to ${code} as watched`,
                    })
                  }
                >
                  <CheckCheck /> Watched up to here
                </Button>
              )}
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
