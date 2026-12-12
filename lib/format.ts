export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const diffSeconds = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, seconds] of units) {
    if (Math.abs(diffSeconds) >= seconds) {
      return rtf.format(Math.round(diffSeconds / seconds), unit);
    }
  }
  return "just now";
}

export interface DurationPart {
  value: number;
  unit: string;
}

const MINUTES_PER = { hour: 60, day: 1_440, month: 43_200, year: 525_600 } as const;

/**
 * Minutes as calendar-style units, largest first, at most `max` of them:
 * 49,000 minutes → 1 month 4 days. A month counts as 30 days, a year as 365.
 */
export function durationParts(minutes: number, max = 2): DurationPart[] {
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return [{ value: total, unit: total === 1 ? "minute" : "minutes" }];

  let rest = total;
  const years = Math.floor(rest / MINUTES_PER.year);
  rest -= years * MINUTES_PER.year;
  const months = Math.floor(rest / MINUTES_PER.month);
  rest -= months * MINUTES_PER.month;
  const days = Math.floor(rest / MINUTES_PER.day);
  rest -= days * MINUTES_PER.day;
  const hours = Math.floor(rest / MINUTES_PER.hour);
  const mins = rest - hours * MINUTES_PER.hour;

  const all: [number, string][] = [
    [years, "year"],
    [months, "month"],
    [days, "day"],
    [hours, "hour"],
    [mins, "minute"],
  ];
  const first = all.findIndex(([v]) => v > 0);

  return all
    .slice(first, first + max)
    .filter(([v]) => v > 0)
    .map(([value, unit]) => ({ value, unit: value === 1 ? unit : `${unit}s` }));
}

/** "1 month 4 days", "3 days 5 hours", "45 minutes". */
export function formatDuration(minutes: number, max = 2): string {
  return durationParts(minutes, max)
    .map((p) => `${p.value} ${p.unit}`)
    .join(" ");
}
