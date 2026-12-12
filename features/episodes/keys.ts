/** React Query keys for episode progress. */
export const episodesKeys = {
  all: ["show-progress"] as const,
  show: (tvId: number) => ["show-progress", tvId] as const,
};
