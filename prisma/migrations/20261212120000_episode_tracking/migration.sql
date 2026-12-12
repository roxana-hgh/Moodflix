-- CreateTable
CREATE TABLE "show_progress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tvId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "posterPath" TEXT,
    "releaseYear" TEXT,
    "genreIds" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "show_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "episode_watch" (
    "id" TEXT NOT NULL,
    "progressId" TEXT NOT NULL,
    "seasonNumber" INTEGER NOT NULL,
    "episodeNumber" INTEGER NOT NULL,
    "runtimeMinutes" INTEGER,
    "watchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "episode_watch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "show_progress_userId_updatedAt_idx" ON "show_progress"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "show_progress_userId_tvId_key" ON "show_progress"("userId", "tvId");

-- CreateIndex
CREATE UNIQUE INDEX "episode_watch_progressId_seasonNumber_episodeNumber_key" ON "episode_watch"("progressId", "seasonNumber", "episodeNumber");

-- AddForeignKey
ALTER TABLE "show_progress" ADD CONSTRAINT "show_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "episode_watch" ADD CONSTRAINT "episode_watch_progressId_fkey" FOREIGN KEY ("progressId") REFERENCES "show_progress"("id") ON DELETE CASCADE ON UPDATE CASCADE;
