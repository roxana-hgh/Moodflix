import Image from "next/image";
import Link from "next/link";
import { CalendarClock, Play } from "lucide-react";
import SectionContext from "@/components/layout/section-context";
import SectionWrapper from "@/components/layout/section-wrapper";
import { tmdbImageUrl } from "@/lib/image";
import { formatAirDate, formatEpisodeCode, type ContinueWatchingItem } from "../types";
import { SeasonSegmentBar } from "./progress-visuals";

/** Shows the viewer is midway through, each with its next episode and a bar per season. */
export function ContinueWatchingSection({ items }: { items: ContinueWatchingItem[] }) {
  if (items.length === 0) return null;

  return (
    <SectionWrapper>
      <SectionContext title="Continue watching" />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.tvId}>
            <ContinueWatchingCard item={item} />
          </li>
        ))}
      </ul>
    </SectionWrapper>
  );
}

function ContinueWatchingCard({ item }: { item: ContinueWatchingItem }) {
  const { summary, nextAirDate } = item;
  const next = summary.next;
  const href = next ? `/tv/${item.tvId}/season/${next.season}#episode-${next.episode}` : `/tv/${item.tvId}`;

  return (
    <Link
      href={href}
      className="group flex h-full gap-4 rounded-xl border bg-card/40 p-3 outline-none transition-colors hover:border-primary/40 hover:bg-card/70 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <div className="relative aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
        {item.posterPath && (
          <Image src={tmdbImageUrl(item.posterPath, "w200")} alt="" fill sizes="64px" className="object-cover" />
        )}
        {next && (
          <span className="absolute inset-0 flex items-center justify-center bg-background/50 opacity-0 transition-opacity group-hover:opacity-100">
            <Play className="size-5 fill-primary text-primary" />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        <p className="truncate text-sm font-medium transition-colors group-hover:text-primary">{item.title}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          {next ? (
            <>
              Up next
              <span className="rounded bg-primary/15 px-1.5 py-px font-mono text-[11px] text-primary tabular-nums">
                {formatEpisodeCode(next)}
              </span>
            </>
          ) : (
            <>
              <CalendarClock className="size-3.5 text-primary" />
              Caught up{nextAirDate ? ` · new episode ${formatAirDate(nextAirDate)}` : ""}
            </>
          )}
        </p>

        <div className="mt-auto pt-3">
          <SeasonSegmentBar seasons={summary.seasons} className="h-1.5" />
          <p className="mt-1.5 flex justify-between text-[11px] text-muted-foreground tabular-nums">
            <span>
              {summary.watchedTotal} / {summary.airedTotal} episodes
            </span>
            <span>{summary.percent}%</span>
          </p>
        </div>
      </div>
    </Link>
  );
}
