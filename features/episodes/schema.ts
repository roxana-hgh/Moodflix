import { z } from "zod";

const episodeRefSchema = z.object({
  season: z.number().int().min(0).max(1000),
  episode: z.number().int().min(0).max(10000),
});

export const setEpisodesWatchedSchema = z.object({
  tvId: z.number().int().positive(),
  episodes: z.array(episodeRefSchema).min(1, "Pick at least one episode.").max(5000),
  watched: z.boolean(),
});

export type SetEpisodesWatchedInput = z.input<typeof setEpisodesWatchedSchema>;
