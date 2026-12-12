"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { invalidateAllListQueries, setInLibrary } from "@/features/lists/hooks";
import { toFavoritedKey } from "@/features/lists/types";
import { getShowProgressAction, setEpisodesWatched } from "./actions";
import { episodesKeys } from "./keys";
import { applyWatched, episodeKey, summarizeProgress, type EpisodeRef, type ShowProgressState } from "./types";

const noopSubscribe = () => () => {};

/**
 * Today as YYYY-MM-DD in the browser, or null during prerender and hydration.
 * Pages here are prerendered and cached, so the date can only be read on the client.
 */
export function useToday(): string | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => new Date().toISOString().slice(0, 10),
    () => null,
  );
}

/** Matches the server's rule (no air date = unaired). Before `today` is known, everything counts as aired. */
export function isAiredOn(airDate: string | null, today: string | null): boolean {
  if (!today) return true;
  return !!airDate && airDate <= today;
}

/** The viewer's progress in a show. Shared by the show page and its season pages. */
export function useShowProgress(tvId: number) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const signedIn = Boolean(session?.user);

  const query = useQuery({
    queryKey: episodesKeys.show(tvId),
    queryFn: async () => {
      const result = await getShowProgressAction(tvId);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    enabled: signedIn,
    staleTime: 60_000,
  });

  return { ...query, signedIn, sessionPending };
}

/** Optimistic: flips the episodes at once, then settles on the server's answer. */
function useSetEpisodesWatched(tvId: number) {
  const queryClient = useQueryClient();
  const key = episodesKeys.show(tvId);

  return useMutation({
    mutationKey: key,
    mutationFn: (input: { episodes: EpisodeRef[]; watched: boolean }) => setEpisodesWatched({ tvId, ...input }),
    onMutate: async ({ episodes, watched }) => {
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<ShowProgressState | null>(key, (prev) =>
        prev ? { ...prev, watched: applyWatched(prev.watched, episodes, watched) } : prev,
      );
    },
    onSuccess: (result) => {
      if (!result.success) {
        toast.error(result.error);
        queryClient.invalidateQueries({ queryKey: key });
        return;
      }
      // While other ticks are still in flight, keep their optimistic state instead.
      if (queryClient.isMutating({ mutationKey: key }) <= 1) queryClient.setQueryData(key, result.data.progress);
      setInLibrary(queryClient, "WATCHED", toFavoritedKey(tvId, "TV"), result.data.inWatched);
      invalidateAllListQueries(queryClient);
    },
    onError: () => {
      toast.error("Couldn't update your progress. Try again.");
      queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

interface MarkOptions {
  /** Shows a toast with an Undo action. Used for bulk changes. */
  message?: string;
}

/** Everything a tracker UI needs: state, summary, and a `mark` that handles sign-in and undo. */
export function useEpisodeTracker(tvId: number) {
  const router = useRouter();
  const progress = useShowProgress(tvId);
  const { mutate } = useSetEpisodesWatched(tvId);
  const state = progress.data ?? null;

  const watchedSet = useMemo(() => new Set(state?.watched ?? []), [state]);
  const summary = useMemo(() => (state ? summarizeProgress(state) : null), [state]);

  function mark(episodes: EpisodeRef[], watched: boolean, options: MarkOptions = {}) {
    if (progress.sessionPending) return;
    if (!progress.signedIn) {
      router.push("/login");
      return;
    }
    // Send only what changes, so Undo restores exactly the previous state.
    const changed = episodes.filter((e) => watchedSet.has(episodeKey(e.season, e.episode)) !== watched);
    if (changed.length === 0) return;

    mutate({ episodes: changed, watched });
    if (options.message) {
      toast.success(options.message, {
        action: { label: "Undo", onClick: () => mutate({ episodes: changed, watched: !watched }) },
      });
    }
  }

  return {
    state,
    summary,
    isLoading: progress.sessionPending || (progress.signedIn && progress.isPending),
    signedIn: progress.signedIn,
    isWatched: (season: number, episode: number) => watchedSet.has(episodeKey(season, episode)),
    mark,
  };
}
