// Plain module: used by the server (actions, profile stats) and the client (optimistic updates).

/** Episode identity within a show, e.g. `"2:5"` for S2E5. */
export type EpisodeKey = `${number}:${number}`;

export interface EpisodeRef {
  season: number;
  episode: number;
}

export interface AiredSeason {
  season: number;
  /** Episode numbers that have aired, ascending. */
  episodes: number[];
}

/** The viewer's progress in one show, as the client holds it. */
export interface ShowProgressState {
  watched: EpisodeKey[];
  aired: AiredSeason[];
  /** Air date of the next unaired episode, when the show is still running. */
  nextAirDate: string | null;
}

export interface SeasonProgress {
  season: number;
  aired: number;
  watched: number;
}

export interface ProgressSummary {
  /** Aired episodes outside specials (season 0). */
  airedTotal: number;
  watchedTotal: number;
  percent: number;
  complete: boolean;
  started: boolean;
  seasons: SeasonProgress[];
  /** First unwatched aired episode, in order. Null when caught up. */
  next: EpisodeRef | null;
}

export const episodeKey = (season: number, episode: number): EpisodeKey => `${season}:${episode}`;

export function parseEpisodeKey(key: EpisodeKey): EpisodeRef {
  const [season, episode] = key.split(":").map(Number);
  return { season, episode };
}

/** Whether an air date (YYYY-MM-DD) is on or before `now`. Unknown dates count as unaired. */
export function hasAired(airDate: string | null, now: Date): boolean {
  return !!airDate && new Date(`${airDate}T00:00:00Z`).getTime() <= now.getTime();
}

export function summarizeProgress(state: Pick<ShowProgressState, "watched" | "aired">): ProgressSummary {
  const watched = new Set(state.watched);
  let airedTotal = 0;
  let watchedTotal = 0;
  let next: EpisodeRef | null = null;

  const seasons = state.aired.map(({ season, episodes }) => {
    let count = 0;
    for (const episode of episodes) {
      if (watched.has(episodeKey(season, episode))) count++;
      else if (!next && season > 0) next = { season, episode };
    }
    if (season > 0) {
      airedTotal += episodes.length;
      watchedTotal += count;
    }
    return { season, aired: episodes.length, watched: count };
  });

  return {
    airedTotal,
    watchedTotal,
    percent: airedTotal ? Math.round((watchedTotal / airedTotal) * 100) : 0,
    complete: airedTotal > 0 && watchedTotal === airedTotal,
    started: watched.size > 0,
    seasons,
    next,
  };
}

// ── Selections. Each returns aired episodes only; the server re-checks them anyway. ──

export function seasonEpisodes(aired: AiredSeason[], season: number): EpisodeRef[] {
  return (aired.find((s) => s.season === season)?.episodes ?? []).map((episode) => ({ season, episode }));
}

/** Every aired episode outside specials. */
export function showEpisodes(aired: AiredSeason[]): EpisodeRef[] {
  return aired.filter((s) => s.season > 0).flatMap((s) => seasonEpisodes(aired, s.season));
}

/** Every aired episode up to and including `target`, specials excluded. */
export function episodesUpTo(aired: AiredSeason[], target: EpisodeRef): EpisodeRef[] {
  return showEpisodes(aired).filter(
    (e) => e.season < target.season || (e.season === target.season && e.episode <= target.episode),
  );
}

/** Applies a change to the watched set, keeping its order stable. */
export function applyWatched(watched: EpisodeKey[], episodes: EpisodeRef[], value: boolean): EpisodeKey[] {
  const keys = episodes.map((e) => episodeKey(e.season, e.episode));
  if (!value) {
    const remove = new Set(keys);
    return watched.filter((k) => !remove.has(k));
  }
  const present = new Set(watched);
  return [...watched, ...keys.filter((k) => !present.has(k))];
}

export function formatEpisodeCode({ season, episode }: EpisodeRef): string {
  return `S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}`;
}

export function formatAirDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

// ── Profile ──

export interface TrackedEpisode {
  seasonNumber: number;
  episodeNumber: number;
  runtimeMinutes: number | null;
  watchedAt: Date;
}

export interface TrackedShow {
  tvId: number;
  title: string;
  posterPath: string | null;
  releaseYear: string | null;
  genreIds: number[];
  updatedAt: Date;
  episodes: TrackedEpisode[];
}

export interface ContinueWatchingItem {
  tvId: number;
  title: string;
  posterPath: string | null;
  summary: ProgressSummary;
  nextAirDate: string | null;
}
