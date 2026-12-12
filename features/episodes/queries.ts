import "server-only";
import { prisma } from "@/services/db/prisma";
import { getShowEpisodeIndex, type SeasonIndexEntry } from "@/features/media/queries";
import {
  episodeKey,
  hasAired,
  summarizeProgress,
  type AiredSeason,
  type ContinueWatchingItem,
  type ShowProgressState,
  type TrackedShow,
} from "./types";

/** Splits a cached episode index into what has aired by `now` and the next upcoming air date. */
export function toAiredState(index: SeasonIndexEntry[], now = new Date()): Pick<ShowProgressState, "aired" | "nextAirDate"> {
  let nextAirDate: string | null = null;
  const aired: AiredSeason[] = index.map((s) => {
    const episodes: number[] = [];
    for (const e of s.episodes) {
      if (hasAired(e.airDate, now)) episodes.push(e.episodeNumber);
      else if (s.seasonNumber > 0 && e.airDate && (!nextAirDate || e.airDate < nextAirDate)) nextAirDate = e.airDate;
    }
    return { season: s.seasonNumber, episodes };
  });
  return { aired, nextAirDate };
}

export async function getShowProgressState(userId: string, tvId: number): Promise<ShowProgressState | null> {
  const [index, progress] = await Promise.all([
    getShowEpisodeIndex(tvId),
    prisma.showProgress.findUnique({
      where: { userId_tvId: { userId, tvId } },
      select: { episodes: { select: { seasonNumber: true, episodeNumber: true } } },
    }),
  ]);
  if (!index) return null;

  return {
    ...toAiredState(index),
    watched: (progress?.episodes ?? []).map((e) => episodeKey(e.seasonNumber, e.episodeNumber)),
  };
}

/** Every show the user has checked episodes in, most recently touched first. */
export async function getTrackedShows(userId: string): Promise<TrackedShow[]> {
  return prisma.showProgress.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      tvId: true,
      title: true,
      posterPath: true,
      releaseYear: true,
      genreIds: true,
      updatedAt: true,
      episodes: { select: { seasonNumber: true, episodeNumber: true, runtimeMinutes: true, watchedAt: true } },
    },
  });
}

/** Unfinished shows with their next episode. Reads the cached episode index of each. */
export async function getContinueWatching(shows: TrackedShow[], limit = 12): Promise<ContinueWatchingItem[]> {
  const now = new Date();
  const items = await Promise.all(
    shows.slice(0, limit * 2).map(async (show) => {
      const index = await getShowEpisodeIndex(show.tvId).catch(() => null);
      if (!index) return null;
      const { aired, nextAirDate } = toAiredState(index, now);
      const summary = summarizeProgress({
        aired,
        watched: show.episodes.map((e) => episodeKey(e.seasonNumber, e.episodeNumber)),
      });
      // Caught up on a running show still belongs here; only a finished show drops out.
      if (summary.complete && !nextAirDate) return null;
      return { tvId: show.tvId, title: show.title, posterPath: show.posterPath, summary, nextAirDate };
    }),
  );
  return items.filter((i) => i !== null).slice(0, limit);
}
