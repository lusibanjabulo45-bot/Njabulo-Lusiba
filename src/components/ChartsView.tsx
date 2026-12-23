import {Flame, Play, Trophy, Zap} from 'lucide-react';
import {useMemo, useState} from 'react';
import {formatSpacedCount} from '../data/socialSeed';
import type {Song, SongStats} from '../types/music';
import {
  DEFAULT_STUDIO_STYLE,
  EXTENDED_COLOR_HEX,
  getBannerBadgeClasses,
  type StudioStyleConfig,
} from '../types/studioStyle';
import {CoverArtwork} from './CoverArtwork';
import {LoveButton} from './LoveButton';

type ChartPeriod = 'week' | 'month' | 'all';

interface ChartsViewProps {
  songs: Song[];
  songStatsMap: Record<string, SongStats>;
  songPlaysMap: Record<string, number>;
  loveCounts: Record<string, number>;
  likedSongsIdSet: Set<string>;
  protectedLatestSongId?: string;
  currentSongId: string | null;
  isPlaying: boolean;
  studioStyle?: StudioStyleConfig;
  onPlaySong: (song: Song) => void;
  onToggleLove: (song: Song) => void;
}

export function ChartsView({
  songs,
  songStatsMap,
  songPlaysMap,
  loveCounts,
  likedSongsIdSet,
  protectedLatestSongId,
  currentSongId,
  isPlaying,
  studioStyle = DEFAULT_STUDIO_STYLE,
  onPlaySong,
  onToggleLove,
}: ChartsViewProps) {
  const [period, setPeriod] = useState<ChartPeriod>('week');
  const trendingBanner = studioStyle.banners.trending;
  const newDropBanner = studioStyle.banners.newDrop;

  const ranked = useMemo(() => {
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    return songs
      .map((song, idx) => {
        const stat = songStatsMap[song.id];
        const totalPlays = Math.max(songPlaysMap[song.id] ?? 0, stat?.plays ?? 0);
        const weeklyPlays = stat?.weeklyPlays ?? totalPlays;
        const monthlyPlays = stat?.monthlyPlays ?? totalPlays;
        const periodPlays =
          period === 'week' ? weeklyPlays : period === 'month' ? monthlyPlays : totalPlays;
        const likes = Math.max(loveCounts[song.id] ?? 0, stat?.likesCount ?? 0, likedSongsIdSet.has(song.id) ? 1 : 0);
        const reups = stat?.reupsCount ?? 0;

        // Score combines live plays + likes + reups so chart updates automatically in real time
        const baseOrderBonus = song.pinned ? Math.max(0, 6 - idx) * 2 : 0;
        const score = periodPlays * 2 + likes * 3 + reups * 2 + baseOrderBonus;

        const isNewDrop =
          song.id === protectedLatestSongId ||
          (song.addedAt > 1000000000000 && now - song.addedAt < sevenDaysMs);
        const isTrendingUp = periodPlays >= 3 || likes >= 2 || song.pinned;

        const ageOk =
          period === 'all' ||
          song.pinned ||
          !song.addedAt ||
          song.addedAt < 1000000000000 ||
          now - song.addedAt <= (period === 'week' ? sevenDaysMs : thirtyDaysMs) ||
          periodPlays > 0;

        return {
          song,
          periodPlays,
          likes,
          score,
          isNewDrop,
          isTrendingUp,
          ageOk,
        };
      })
      .filter((entry) => entry.ageOk)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }, [likedSongsIdSet, loveCounts, period, protectedLatestSongId, songPlaysMap, songStatsMap, songs]);

  const rankBadgeStyle = (rank: number) => {
    if (rank === 1) return 'bg-[#F5BE3F] text-black shadow-[0_0_16px_rgba(245,190,63,0.75)]';
    if (rank === 2) return 'bg-[#E2E8F0] text-black shadow-[0_0_12px_rgba(226,232,240,0.5)]';
    if (rank === 3) return 'bg-[#CD7F32] text-black shadow-[0_0_12px_rgba(205,127,50,0.5)]';
    return 'bg-[#161B26] text-white/80 border border-white/15';
  };

  return (
    <section aria-label="SibaTune Charts Top 10" className="space-y-4">
      {/* Live Caption Banner */}
      <div className="rounded-2xl border border-[#FFD700]/45 bg-[#141006] p-4 shadow-[0_0_26px_rgba(255,215,0,0.2)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p
              className="inline-flex items-center gap-1.5 text-sm font-black tracking-[0.18em]"
              style={{
                color: EXTENDED_COLOR_HEX[trendingBanner.color],
                textShadow: `0 0 12px ${EXTENDED_COLOR_HEX[trendingBanner.color]}`,
              }}
            >
              <Zap className="h-4 w-4 fill-current" />
              <span>{trendingBanner.text || 'TRENDING THIS WEEK'}</span>
            </p>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold text-white">
              <Trophy className="h-5 w-5 text-[#F5BE3F]" />
              <span>SibaTune Top 10 Charts</span>
            </h1>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wider ${getBannerBadgeClasses(
              trendingBanner.badgeStyle,
            )}`}
          >
            TOP 10
          </span>
        </div>

        {/* Period Filter Buttons */}
        <div className="mt-4 flex items-center gap-2">
          {[
            {id: 'week' as const, label: 'This Week'},
            {id: 'month' as const, label: 'This Month'},
            {id: 'all' as const, label: 'All Time'},
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-extrabold tracking-wide transition ${
                period === opt.id
                  ? 'bg-[#FFD700] text-black shadow-[0_0_14px_rgba(255,215,0,0.6)]'
                  : 'border border-white/15 bg-black/70 text-white/75 hover:border-[#FFD700]/60'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top 10 Ranked Rows */}
      {ranked.length === 0 ? (
        <div className="rounded-2xl border border-white/15 bg-[#0B0B0B] p-8 text-center">
          <Trophy className="mx-auto h-10 w-10 text-[#F5BE3F]" />
          <p className="mt-3 text-base font-extrabold text-white">
            No charts yet - Be the first to trend
          </p>
          <p className="mt-1 text-xs text-white/60">
            Play and love tracks to launch them onto SibaTune Top 10.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {ranked.map((item, index) => {
            const rank = index + 1;
            const active = currentSongId === item.song.id;
            const loved = likedSongsIdSet.has(item.song.id);
            return (
              <div
                key={item.song.id}
                className={`flex items-center gap-3 rounded-2xl border p-2.5 transition ${
                  active
                    ? 'border-[#F5BE3F] bg-[#161209]'
                    : 'border-white/10 bg-[#0B0B0B] hover:border-white/25'
                }`}
              >
                {/* Rank Badge */}
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono-tabular text-sm font-black ${rankBadgeStyle(
                    rank,
                  )}`}
                >
                  {rank}
                </span>

                {/* Tap cover & info to Play */}
                <button
                  type="button"
                  onClick={() => onPlaySong(item.song)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <CoverArtwork
                    coverDataUrl={item.song.coverDataUrl}
                    alt={item.song.title}
                    watermarkSize="xs"
                    className="h-12 w-12 shrink-0 rounded-lg"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className={`truncate text-sm font-extrabold ${active ? 'text-[#F5BE3F]' : 'text-white'}`}>
                        {item.song.title}
                      </p>
                    </div>
                    <p className="truncate text-xs text-white/65">{item.song.artist}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] font-bold">
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-white/75">
                        <Play className={`h-2.5 w-2.5 fill-current ${active && isPlaying ? 'text-[#FFD700]' : 'text-[#F5BE3F]'}`} />
                        {formatSpacedCount(item.periodPlays)} plays
                      </span>
                      {item.isNewDrop && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-black ${getBannerBadgeClasses(
                            newDropBanner.badgeStyle,
                          )}`}
                        >
                          {newDropBanner.text || 'NEW DROP'}
                        </span>
                      )}
                      {item.isTrendingUp && (
                        <span className="inline-flex items-center gap-0.5 text-[#F5BE3F]">
                          <Flame className="h-3 w-3 text-[#FF5722]" />
                          Trending Up 🔥
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                {/* Customized Electric Like Button */}
                <LoveButton
                  isLoved={loved}
                  count={item.likes}
                  colorScheme={studioStyle.buttons.likeColor}
                  animationStyle={studioStyle.buttons.likeAnimation}
                  onToggle={() => onToggleLove(item.song)}
                  size="sm"
                />
              </div>
            );
          })}
        </div>
      )}

      <div aria-hidden="true" className="h-20" />
    </section>
  );
}
