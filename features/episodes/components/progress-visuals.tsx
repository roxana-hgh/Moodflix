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
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-primary/15" />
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
 * With `tvId`, each segment links to its season page.
 */
export function SeasonSegmentBar({
  seasons,
  tvId,
  className,
}: {
  seasons: SeasonProgress[];
  tvId?: number;
  className?: string;
}) {
  const visible = seasons.filter((s) => s.season > 0 && s.aired > 0);
  if (visible.length === 0) return null;

  return (
    <div className={cn("flex h-2 gap-1", className)}>
      {visible.map((s) => {
        const fill = (s.watched / s.aired) * 100;
        const label = `Season ${s.season}: ${s.watched} of ${s.aired} episodes watched`;
        const bar = (
          <span className="block h-full overflow-hidden rounded-full bg-primary/15">
            <span
              className={cn(
                "block h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                fill === 100 ? "bg-primary" : "bg-primary/70",
              )}
              style={{ width: `${fill}%` }}
            />
          </span>
        );

        return tvId ? (
          <Link
            key={s.season}
            href={`/tv/${tvId}/season/${s.season}`}
            title={label}
            aria-label={label}
            className="block min-w-1.5 basis-0 py-0 outline-none transition-transform hover:scale-y-150 focus-visible:scale-y-150"
            style={{ flexGrow: s.aired }}
          >
            {bar}
          </Link>
        ) : (
          <span key={s.season} title={label} className="block min-w-1.5 basis-0" style={{ flexGrow: s.aired }}>
            {bar}
          </span>
        );
      })}
    </div>
  );
}
