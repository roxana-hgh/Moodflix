import Link from "next/link";
import { cn } from "@/lib/utils";
import type { SeasonProgress } from "../types";

export function ProgressRing({
  percent,
  size = 64,
  stroke = 6,
  className,
  children,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(Math.max(percent, 0), 100) / 100);

  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-foreground/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

/**
 * One segment per season, sized by its aired episodes and filled by what's watched.
 * With `tvId`, each segment links to its season page. `labels` prints S1, S2… under the segments.
 */
export function SeasonSegmentBar({
  seasons,
  tvId,
  labels = false,
  className,
}: {
  seasons: SeasonProgress[];
  tvId?: number;
  labels?: boolean;
  className?: string;
}) {
  const visible = seasons.filter((s) => s.season > 0 && s.aired > 0);
  if (visible.length === 0) return null;
  const showLabels = labels && visible.length <= 16;

  return (
    <div className={cn("flex gap-0.5", className)}>
      {visible.map((s) => {
        const fill = s.watched / s.aired;
        const done = fill === 1;
        const label = `Season ${s.season}: ${s.watched} of ${s.aired} episodes watched`;
        const body = (
          <>
            <span className="block h-[3px] overflow-hidden rounded-full bg-foreground/10 transition-transform duration-200 ease-out group-hover/seg:scale-y-[2] group-focus-visible/seg:scale-y-[2] motion-reduce:transition-none">
              <span
                className={cn(
                  "block h-full w-full origin-left rounded-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  done ? "bg-primary" : "bg-primary/70",
                )}
                style={{ transform: `scaleX(${fill})` }}
              />
            </span>
            {showLabels && (
              <span
                className={cn(
                  "mt-2 block truncate text-[11px] tabular-nums transition-colors",
                  done ? "text-primary" : fill > 0 ? "text-foreground/80" : "text-muted-foreground/60",
                  tvId && "group-hover/seg:text-foreground",
                )}
              >
                S{s.season}
              </span>
            )}
          </>
        );

        return tvId ? (
          <Link
            key={s.season}
            href={`/tv/${tvId}/season/${s.season}`}
            title={label}
            aria-label={label}
            className="group/seg block min-w-2 basis-0 rounded-sm py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            style={{ flexGrow: s.aired }}
          >
            {body}
          </Link>
        ) : (
          <span key={s.season} title={label} className="block min-w-2 basis-0 py-1" style={{ flexGrow: s.aired }}>
            {body}
          </span>
        );
      })}
    </div>
  );
}
