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
              "group/ep scroll-mt-44 rounded-2xl border border-surface-line bg-surface px-3 shadow-[inset_0_1px_0_0_var(--surface-edge)] transition-colors duration-300 last:border-b sm:px-4",
              "hover:border-foreground/15 data-[state=open]:bg-surface-line/40",
              watched && "border-primary/20 bg-primary/[0.03]",
              isNext && "border-primary/50 bg-primary/[0.06] shadow-[0_0_0_4px] shadow-primary/5",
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
                  <div className="relative hidden h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border/40 min-[420px]:block">
                    {ep.stillPath && (
                      <Image
                        src={tmdbImageUrl(ep.stillPath)}
                        alt=""
                        fill
                        sizes="96px"
                        className={cn(
                          "object-cover transition-[filter,transform] duration-500 ease-out group-hover/ep:scale-[1.03] motion-reduce:transition-none",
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
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono tabular-nums">{code}</span>
                      {isNext && (
                        <span className="rounded-full bg-primary px-2 py-px text-[10px] font-semibold text-primary-foreground">
                          Up next
                        </span>
                      )}
                    </span>
                    <span className={cn("mt-0.5 text-[15px] font-medium leading-snug", watched && "text-muted-foreground")}>
                      {ep.name}
                    </span>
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
              <p className="max-w-prose leading-relaxed">{ep.overview || "No overview available."}</p>
              {aired && seasonNumber > 0 && (ep.episodeNumber > 1 || seasonNumber > 1) && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3 rounded-full transition-transform duration-100 active:scale-[0.97]"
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
