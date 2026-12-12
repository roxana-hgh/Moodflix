"use server";

import { getCurrentUserId } from "@/lib/auth";
import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/services/db/prisma";
import { EMPTY_MEDIA_META, getMediaMeta, getShowEpisodeIndex, getTVDetails } from "@/features/media/queries";
import { getShowProgressState, toAiredState } from "./queries";
import { setEpisodesWatchedSchema, type SetEpisodesWatchedInput } from "./schema";
import { episodeKey, summarizeProgress, type EpisodeKey, type ShowProgressState } from "./types";

type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

// No refresh() here: the show and season pages are shared TMDB pages and the tracker
// updates React Query itself. Profile pages read progress per request anyway.

/** The viewer's progress in a show, for the client. `null` when signed out. */
export async function getShowProgressAction(tvId: number): Promise<ActionResult<ShowProgressState | null>> {
  const userId = await getCurrentUserId();
  if (!userId) return { success: true, data: null };
  if (!Number.isInteger(tvId) || tvId <= 0) return { success: false, error: "Invalid show." };

  const state = await getShowProgressState(userId, tvId);
  if (!state) return { success: false, error: "Show not found." };
  return { success: true, data: state };
}

/**
 * Marks episodes watched or unwatched. Only aired episodes are accepted.
 * Keeps the WATCHED list in step: a show joins it when every aired episode is
 * checked, and leaves it when a finished show is unchecked again.
 */
export async function setEpisodesWatched(
  input: SetEpisodesWatchedInput,
): Promise<ActionResult<{ progress: ShowProgressState; inWatched: boolean }>> {
  const userId = await getCurrentUserId();
  if (!userId) return { success: false, error: "Sign in to track episodes." };

  const parsed = setEpisodesWatchedSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };
  const { tvId, episodes, watched } = parsed.data;

  const index = await getShowEpisodeIndex(tvId);
  if (!index) return { success: false, error: "Show not found." };

  const { aired } = toAiredState(index);
  const runtimes = new Map<EpisodeKey, number | null>();
  for (const season of index) {
    const airedHere = new Set(aired.find((s) => s.season === season.seasonNumber)?.episodes);
    for (const e of season.episodes) {
      if (airedHere.has(e.episodeNumber)) runtimes.set(episodeKey(season.seasonNumber, e.episodeNumber), e.runtime);
    }
  }

  const targets = [...new Set(episodes.map((e) => episodeKey(e.season, e.episode)))].filter((k) => runtimes.has(k));
  if (targets.length === 0) return { success: false, error: "Those episodes haven't aired yet." };

  const existing = await prisma.showProgress.findUnique({
    where: { userId_tvId: { userId, tvId } },
    select: { id: true, episodes: { select: { id: true, seasonNumber: true, episodeNumber: true } } },
  });
  const wasComplete = summarizeProgress({
    aired,
    watched: (existing?.episodes ?? []).map((e) => episodeKey(e.seasonNumber, e.episodeNumber)),
  }).complete;

  if (watched) {
    const progressId = existing?.id ?? (await createShowProgress(userId, tvId));
    if (!progressId) return { success: false, error: "Show not found." };

    await prisma.$transaction([
      prisma.episodeWatch.createMany({
        data: targets.map((key) => {
          const [seasonNumber, episodeNumber] = key.split(":").map(Number);
          return { progressId, seasonNumber, episodeNumber, runtimeMinutes: runtimes.get(key) ?? null };
        }),
        skipDuplicates: true,
      }),
      prisma.showProgress.update({ where: { id: progressId }, data: { updatedAt: new Date() } }),
    ]);
  } else if (existing) {
    const remove = new Set<string>(targets);
    const ids = existing.episodes.filter((e) => remove.has(episodeKey(e.seasonNumber, e.episodeNumber))).map((e) => e.id);

    if (ids.length === existing.episodes.length) {
      // Nothing left to track: drop the show so it leaves "Continue watching".
      await prisma.showProgress.delete({ where: { id: existing.id } });
    } else if (ids.length > 0) {
      await prisma.$transaction([
        prisma.episodeWatch.deleteMany({ where: { id: { in: ids } } }),
        prisma.showProgress.update({ where: { id: existing.id }, data: { updatedAt: new Date() } }),
      ]);
    }
  }

  const progress = await getShowProgressState(userId, tvId);
  if (!progress) return { success: false, error: "Show not found." };

  const isComplete = summarizeProgress(progress).complete;
  if (isComplete !== wasComplete) await syncWatchedList(userId, tvId, isComplete);

  const inWatched =
    (await prisma.listItem.count({
      where: { list: { userId, type: "WATCHED" }, tmdbId: tvId, mediaType: "TV" },
    })) > 0;

  return { success: true, data: { progress, inWatched } };
}

async function createShowProgress(userId: string, tvId: number): Promise<string | null> {
  const show = await getTVDetails(tvId);
  if (!show) return null;

  const where = { userId_tvId: { userId, tvId } };
  try {
    const created = await prisma.showProgress.upsert({
      where,
      create: {
        userId,
        tvId,
        title: show.title,
        posterPath: show.posterPath,
        releaseYear: show.releaseYear || null,
        genreIds: show.genres.map((g) => g.id),
      },
      update: {},
      select: { id: true },
    });
    return created.id;
  } catch (error) {
    // Two quick first ticks can race to create the row; the loser reads the winner's.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return (await prisma.showProgress.findUnique({ where, select: { id: true } }))?.id ?? null;
    }
    throw error;
  }
}

async function syncWatchedList(userId: string, tvId: number, complete: boolean) {
  const list = await prisma.list.findFirst({ where: { userId, type: "WATCHED" }, select: { id: true } });
  if (!list) return;

  if (!complete) {
    await prisma.listItem.deleteMany({ where: { listId: list.id, tmdbId: tvId, mediaType: "TV" } });
    return;
  }

  const [show, meta] = await Promise.all([
    getTVDetails(tvId),
    getMediaMeta("TV", tvId).catch(() => EMPTY_MEDIA_META),
  ]);
  if (!show) return;

  await prisma.listItem.upsert({
    where: { listId_tmdbId_mediaType: { listId: list.id, tmdbId: tvId, mediaType: "TV" } },
    create: {
      listId: list.id,
      tmdbId: tvId,
      mediaType: "TV",
      title: show.title,
      posterPath: show.posterPath,
      releaseYear: show.releaseYear || null,
      ...meta,
    },
    update: {},
  });
}
