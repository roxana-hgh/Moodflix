import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/features/profile/queries";
import { ProfileHeader } from "@/features/profile/components/profile-header";
import { getRecentListsWithPreview, getUserListByType } from "@/features/lists/queries";
import { buildWatchedCharts, buildWatchedStats, toListCardItem } from "@/features/lists/types";
import { MediaCardCompact } from "@/components/media/media-card-compact";
import { MediaCarousel } from "@/components/shared/media-carousel";
import SectionWrapper from "@/components/layout/section-wrapper";
import SectionContext from "@/components/layout/section-context";
import { RecentListsSection } from "@/features/lists/components/recent-lists-section";
import { getFavoriteCharacters } from "@/features/characters/queries";
import { FavoriteCharactersSection } from "@/features/characters/components/favorite-characters-section";
import { getUserReviews } from "@/features/reviews/queries";
import { ReviewsSection } from "@/features/reviews/components/reviews-section";
import { getMovieGenres, getTVGenres } from "@/features/media/queries";
import { WatchedStatsSection } from "@/features/profile/components/watched-stats-section";
import { WatchedChartsCard } from "@/features/profile/components/watched-charts-card";
import { getContinueWatching, getTrackedShows } from "@/features/episodes/queries";
import { ContinueWatchingSection } from "@/features/episodes/components/continue-watching-section";

async function ProfilePage() {
  const profile = await getCurrentUserProfile();

  if (!profile) {
    redirect("/login");
  }

  const [favorites, watchlist, watched, recentLists, characters, reviews, movieGenres, tvGenres, tracked] = await Promise.all([
    getUserListByType(profile.id, "FAVORITE"),
    getUserListByType(profile.id, "WATCHLIST"),
    getUserListByType(profile.id, "WATCHED"),
    getRecentListsWithPreview(profile.id, 4, 4),
    getFavoriteCharacters(profile.id, 20),
    getUserReviews(profile.id, { take: 6, includeDrafts: true }, profile.id),
    getMovieGenres(),
    getTVGenres(),
    getTrackedShows(profile.id),
  ]);

  const stats = buildWatchedStats(watched, movieGenres, tvGenres, tracked);
  const charts = buildWatchedCharts(watched, movieGenres, tvGenres, tracked);
  const continueWatching = await getContinueWatching(tracked, 6);


  return (
    <div className="h-full py-5">
      <div className="max-w-6xl px-4 sm:px-6 mx-auto h-full">
        <div className="flex flex-col h-full gap-6">
          <ProfileHeader profile={profile} />
          <WatchedStatsSection stats={stats} monthlyHours={charts.monthly.all} />
          <ContinueWatchingSection items={continueWatching} />
          <SectionWrapper>
            <div className="  mx-auto">
              <SectionContext title="Watched" buttonText="See all" ButtonLink="/profile/watched" />
              {watched.length === 0 ? (
                <div className="py-3 text-center">
                  <p className="text-sm text-muted-foreground">No watched items yet.</p>
                </div>
              ) : (
                <MediaCarousel itemsPerView={{ base: 2, sm: 3, md: 4, lg: 6, xl: 8 }} autoplay={false}>
                  {watched.map((item) => (
                    <MediaCardCompact key={item.id} {...toListCardItem(item)} />
                  ))}
                </MediaCarousel>
              )}
            </div>
          </SectionWrapper>

          <SectionWrapper>
            <div className="  mx-auto">
              <SectionContext title="Favorites" buttonText="See all" ButtonLink="/profile/favorites" />
              {favorites.length === 0 ? (
                <div className="py-3 text-center">
                  <p className="text-sm text-muted-foreground">No favorites yet.</p>
                </div>
              ) : (
                <MediaCarousel itemsPerView={{ base: 2, sm: 3, md: 4, lg: 6, xl: 8 }} autoplay={false}>
                  {favorites.map((item) => (
                    <MediaCardCompact key={item.id} {...toListCardItem(item)} />
                  ))}
                </MediaCarousel>
              )}
            </div>
          </SectionWrapper>

          <SectionWrapper>
            <div className="  mx-auto">
              <SectionContext title="Watchlist" buttonText="See all" ButtonLink="/profile/watchlist" />
              {watchlist.length === 0 ? (
                <div className="py-3 text-center">
                  <p className="text-sm text-muted-foreground">No items in watchlist.</p>
                </div>
              ) : (
                <MediaCarousel itemsPerView={{ base: 2, sm: 3, md: 4, lg: 6, xl: 8 }} autoplay={false}>
                  {watchlist.map((item) => (
                    <MediaCardCompact key={item.id} {...toListCardItem(item)} />
                  ))}
                </MediaCarousel>
              )}
            </div>
          </SectionWrapper>

          <ReviewsSection
            title="Reviews"
            seeAllHref="/profile/reviews"
            reviews={reviews}
            isAuthenticated
            emptyText="You haven't written any reviews yet."
            createHref="/reviews/new"
          />

          <FavoriteCharactersSection characters={characters} />
          <SectionWrapper>
            <div className="mx-auto">
              <SectionContext title="Your watching, charted" />
              <WatchedChartsCard charts={charts} />
            </div>
          </SectionWrapper>

          <RecentListsSection lists={recentLists} />
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;