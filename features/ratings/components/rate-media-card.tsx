"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowUp, Loader2, LogIn, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { deleteRating, upsertRating } from "../actions";
import type { UserRating } from "../types";
import { scoreLabel, scoreTone } from "@/features/ratings/rating-tone";

const STEP = 0.5;
const MAX_COMMENT = 2000;
const SEGMENTS = Array.from({ length: 10 }, (_, i) => i + 1);

const clampScore = (n: number) => Math.min(10, Math.max(0, Math.round(n / STEP) * STEP));

interface RateMediaCardProps {
  tmdbId: number;
  mediaType: "MOVIE" | "TV";
  title: string;
  isSignedIn: boolean;
  initialRating: UserRating | null;
}

export function RateMediaCard({ tmdbId, mediaType, title, isSignedIn, initialRating }: RateMediaCardProps) {
  const [score, setScore] = useState<number | null>(initialRating?.score ?? null);
  const [hover, setHover] = useState<number | null>(null);
  const [comment, setComment] = useState(initialRating?.comment ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const meterRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  // While hovering the meter, preview the score under the pointer.
  const shown = hover ?? score;
  const tone = scoreTone(shown);
  const isPreview = hover !== null && hover !== score;

  const hasExisting = initialRating !== null;
  const trimmed = comment.trim();
  const isDirty = score !== (initialRating?.score ?? null) || trimmed !== (initialRating?.comment ?? "");
  const submitLabel = hasExisting ? "Update" : trimmed ? "Post" : "Save";
  const canSave = !pending && score !== null && isDirty;
  const interactive = isSignedIn && !pending;

  // Pointer x → score in half steps. Any touch inside a segment counts, so the minimum tap is 0.5.
  const scoreAt = (clientX: number) => {
    const rect = meterRef.current!.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.max(STEP, Math.ceil(ratio * 20) / 2);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setScore(scoreAt(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const next = scoreAt(e.clientX);
    if (dragging.current) setScore(next);
    else if (e.pointerType === "mouse") setHover(next);
  };

  const handlePointerUp = () => {
    dragging.current = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const current = score ?? 0;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = current + STEP;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = current - STEP;
    else if (e.key === "PageUp") next = current + 1;
    else if (e.key === "PageDown") next = current - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 10;
    else if (/^[0-9]$/.test(e.key)) next = e.key === "0" ? 10 : Number(e.key);
    if (next === null) return;
    e.preventDefault();
    setScore(clampScore(next));
  };

  const handleSave = () => {
    if (!canSave || score === null) return;
    setError(null);
    startTransition(async () => {
      const res = await upsertRating({
        tmdbId,
        mediaType,
        score,
        comment: trimmed || null,
      });
      if (!res.ok) setError(res.error);
    });
  };

  const handleRemove = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteRating({ tmdbId, mediaType });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setScore(null);
      setComment("");
    });
  };

  return (
    <div className="surface w-full rounded-2xl p-4 sm:px-5">
      <div className="flex items-center gap-4 sm:gap-6">
        {/* Score readout */}
        <div className="flex w-24 shrink-0 flex-col sm:w-28">
          <span
            className={cn(
              "text-3xl font-semibold leading-none tracking-[-0.03em] tabular-nums transition-[color,opacity] duration-200",
              shown === null ? "text-muted-foreground/30" : tone.text,
              isPreview && "opacity-60",
            )}
          >
            {shown === null ? "–" : shown.toFixed(1)}
          </span>
          <span className="mt-1 truncate text-xs text-muted-foreground">
            {shown === null ? (hasExisting ? "Your rating" : "Rate it") : scoreLabel(shown)}
          </span>
        </div>

        {/* Slim segmented meter; the padding gives touch a taller target than the pills. */}
        <div
          ref={meterRef}
          role="slider"
          tabIndex={interactive ? 0 : -1}
          aria-label={`Rate ${title} out of 10`}
          aria-valuemin={0}
          aria-valuemax={10}
          aria-valuenow={score ?? 0}
          aria-valuetext={score === null ? "Not rated" : `${score.toFixed(1)}, ${scoreLabel(score)}`}
          aria-disabled={!interactive}
          title={interactive && score === null ? "Drag, or use the arrow and number keys" : undefined}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHover(null)}
          onKeyDown={handleKeyDown}
          className={cn(
            "group flex min-w-0 flex-1 touch-none select-none gap-1 rounded-full py-3 outline-none sm:gap-1.5",
            "focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            interactive ? "cursor-pointer" : "cursor-not-allowed opacity-50",
          )}
        >
          {SEGMENTS.map((n) => {
            const fill = shown === null ? 0 : Math.min(1, Math.max(0, shown - (n - 1)));
            return (
              <div
                key={n}
                className="relative h-2 flex-1 overflow-hidden rounded-full bg-foreground/8 transition-transform duration-200 ease-out group-hover:scale-y-150 motion-reduce:transition-none"
              >
                <div
                  className={cn(
                    "absolute inset-0 origin-left transition-[transform,background-color,opacity] duration-200 ease-out motion-reduce:transition-none",
                    tone.fill,
                    isPreview && "opacity-50",
                  )}
                  style={{ transform: `scaleX(${fill})` }}
                />
              </div>
            );
          })}
        </div>

        {!isSignedIn ? (
          <Button asChild size="sm" variant="secondary" className="shrink-0 rounded-full">
            <Link href="/login">
              <LogIn className="size-3.5" /> Sign in to rate
            </Link>
          </Button>
        ) : (
          hasExisting && (
            <button
              type="button"
              disabled={pending}
              onClick={handleRemove}
              aria-label="Remove rating"
              title="Remove rating"
              className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground/70 outline-none transition-colors hover:bg-rose-500/10 hover:text-rose-400 focus-visible:ring-2 focus-visible:ring-ring/60 disabled:opacity-40"
            >
              <Trash2 className="size-4" />
            </button>
          )
        )}
      </div>

      {/* The comment field appears once a score exists (a comment requires a score). */}
      {isSignedIn && score !== null && (
        <div className="mt-3 flex items-end gap-2 rounded-3xl border border-surface-line bg-background/60 p-1.5 pl-4 transition-colors duration-200 animate-in fade-in-0 slide-in-from-top-1 focus-within:border-primary/40 motion-reduce:animate-none">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                handleSave();
              }
            }}
            disabled={pending}
            rows={1}
            aria-label="Comment"
            placeholder="Add a comment (optional)"
            className="field-sizing-content max-h-40 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-none"
          />
          {comment.length > MAX_COMMENT * 0.9 && (
            <span className="self-center text-[11px] tabular-nums text-amber-400">
              {comment.length}/{MAX_COMMENT}
            </span>
          )}
          <Button
            type="button"
            size="sm"
            disabled={!canSave}
            onClick={handleSave}
            aria-label={submitLabel}
            className="h-8 shrink-0 gap-1.5 rounded-full px-3.5 transition-transform duration-100 active:scale-95"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <ArrowUp className="size-3.5" />}
            <span className="hidden sm:inline">{submitLabel}</span>
          </Button>
        </div>
      )}

      {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
    </div>
  );
}
