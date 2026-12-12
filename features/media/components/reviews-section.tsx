"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, MessageSquareText } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { scoreTone } from "@/features/ratings/rating-tone";
import type { Review } from "../types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 6;
const FADE_MASK = "linear-gradient(to bottom, black 55%, transparent 100%)";

/** The reviewer's score as a toned pill with a thin fill bar under it. */
function ScoreBadge({ rating }: { rating: number }) {
  const tone = scoreTone(rating);

  return (
    <div
      className="flex shrink-0 flex-col items-end gap-1.5"
      aria-label={`Rated ${rating.toFixed(1)} out of 10`}
    >
      <span className="flex items-baseline gap-0.5" aria-hidden>
        <span className={cn("text-lg font-semibold leading-none tabular-nums tracking-[-0.02em]", tone.text)}>
          {rating.toFixed(1)}
        </span>
        <span className="text-[11px] text-muted-foreground/60">/10</span>
      </span>
      <span className="block h-1 w-14 overflow-hidden rounded-full bg-foreground/8" aria-hidden>
        <span
          className={cn("block h-full w-full origin-left rounded-full", tone.fill)}
          style={{ transform: `scaleX(${rating / 10})` }}
        />
      </span>
    </div>
  );
}

function ReviewItem({ review }: { review: Review }) {
  const [expanded, setExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);
  const contentRef = useRef<HTMLParagraphElement>(null);

  // Measure actual overflow; clamp height depends on width and font, not string length.
  useEffect(() => {
    const el = contentRef.current;
    if (!el || expanded) return;

    const checkOverflow = () => setIsClamped(el.scrollHeight - el.clientHeight > 1);
    checkOverflow();

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, review.content]);

  const isMoodflix = review.source === "moodflix";

  return (
    <article className="px-4 py-5 transition-colors duration-200 hover:bg-foreground/[0.02] sm:px-6">
      <header className="flex items-start gap-3">
        <Avatar className="size-10 shrink-0 ring-1 ring-border/60">
          <AvatarImage src={review.avatarUrl ?? undefined} alt={review.author} />
          <AvatarFallback className="bg-foreground/6 text-xs font-medium">
            {review.author.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-foreground">{review.author}</span>
            {isMoodflix && (
              <span className="shrink-0 rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
                Moodflix
              </span>
            )}
          </div>
          <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground/80">
            {review.username && <span className="truncate">@{review.username}</span>}
            <span>{review.createdAtLabel}</span>
            {review.source === "tmdb" && <span>From TMDB</span>}
          </p>
        </div>

        {review.rating !== null && <ScoreBadge rating={review.rating} />}
      </header>

      <p
        ref={contentRef}
        className={cn(
          "mt-3 max-w-[75ch] whitespace-pre-line text-sm leading-relaxed text-foreground/85 sm:pl-[3.25rem]",
          !expanded && "line-clamp-5",
        )}
        style={!expanded && isClamped ? { maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK } : undefined}
      >
        {review.content}
      </p>

      {(isClamped || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="mt-2 flex items-center gap-1 rounded-sm sm:ml-[3.25rem] text-xs font-medium text-primary outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {expanded ? "Show less" : "Read the full review"}
          <ChevronDown
            className={cn(
              "size-3.5 transition-transform duration-300 motion-reduce:transition-none",
              expanded && "rotate-180",
            )}
          />
        </button>
      )}
    </article>
  );
}

export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/70 px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/12 text-primary">
          <MessageSquareText className="size-5" />
        </span>
        <p className="text-base font-semibold">No reviews yet</p>
        <p className="max-w-xs text-sm text-muted-foreground">
          Rate it and add a few words. Yours will be the first one here.
        </p>
      </div>
    );
  }

  const visibleReviews = reviews.slice(0, visibleCount);
  const remaining = reviews.length - visibleCount;
  const moodflixCount = reviews.filter((r) => r.source === "moodflix").length;

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-baseline justify-between gap-3 px-1 pb-1">
        <p className="text-sm">
          <span className="font-semibold tabular-nums">{reviews.length}</span>{" "}
          <span className="text-muted-foreground">{reviews.length === 1 ? "review" : "reviews"}</span>
        </p>
        {moodflixCount > 0 && (
          <p className="text-xs text-muted-foreground">
            {moodflixCount} from Moodflix, {reviews.length - moodflixCount} from TMDB
          </p>
        )}
      </div>

      <div className="surface overflow-hidden rounded-2xl">
        <div className="divide-y divide-surface-line">
          {visibleReviews.map((review, i) => (
            <div
              key={review.id}
              className="animate-in fade-in-0 duration-300 fill-mode-both motion-reduce:animate-none"
              style={{ animationDelay: `${(i % PAGE_SIZE) * 40}ms` }}
            >
              <ReviewItem review={review} />
            </div>
          ))}
        </div>

        {remaining > 0 && (
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="flex w-full items-center justify-center gap-1.5 border-t border-surface-line py-3 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.03] hover:text-foreground focus-visible:bg-foreground/[0.05]"
          >
            Show {Math.min(remaining, PAGE_SIZE)} more
            <ChevronDown className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
