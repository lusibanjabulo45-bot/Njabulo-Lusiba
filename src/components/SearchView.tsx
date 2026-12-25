import {
  Check,
  ChevronRight,
  Crown,
  Download,
  Film,
  Headphones,
  Loader2,
  Lock,
  MessageCircle,
  Pause,
  Play,
  User,
  UserPlus,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {formatCompactCount, isProfileVerified, mapArtistIdToProfileId} from '../data/socialSeed';
import type {ArtistProfile, Playlist, SocialProfile, Song, SongStats, VideoItem} from '../types/music';
import type {LikeAnimationOption, LikeColorOption} from '../types/studioStyle';
import {getFollowRelation} from '../utils/followUtils';
import {
  buildProvinceChart,
  extractSongProvince,
  formatPlaysLabel,
  SEARCH_PROVINCE_CHIPS_BASE,
  type SAProvince,
} from '../utils/sibaRules';
import {AudiobookCover} from './AudiobookCover';
import {CoverArtwork} from './CoverArtwork';
import {PlayingEqualizer} from './PlayingEqualizer';
import {PlaylistRow} from './PlaylistRow';
import {SongRow} from './SongRow';
import {VerifiedBadge} from './VerifiedBadge';

type SearchFilterTab = 'all' | 'songs' | 'albums' | 'audiobooks' | 'artists';

interface SearchViewProps {
  query: string;
  isOnline?: boolean;
  offlineSongs?: Song[];
  catalogSongs?: Song[];
  audiobooks?: Song[];
  songStatsMap?: Record<string, SongStats>;
  profilesMap?: Record<string, SocialProfile>;
  waitlistCounts?: Record<string, number>;
  userProvince?: SAProvince;
  matchedSongs: Song[];
  matchedBeats: Song[];
  matchedVideos: VideoItem[];
  matchedArtists: ArtistProfile[];
  matchedPlaylists: Playlist[];
  matchedMakhedama: boolean;
  currentSongId: string | null;
  isPlaying: boolean;
  downloadingIds: Set<string>;
  likedSongsIdSet: Set<string>;
  loveCounts: Record<string, number>;
  songPlaysMap: Record<string, number>;
  verifiedArtistNames: Set<string>;
  protectedLatestSongId?: string;
  likeColor?: LikeColorOption;
  likeAnimation?: LikeAnimationOption;
  nowMs?: number;
  offlineMeta: Map<string, {sizeBytes: number; fileName: string; savedAt: number}>;
  myFollowingIds: Set<string>;
  myFollowerIds?: Set<string>;
  popularTags?: string[];
  followBusy: boolean;
  currentProfileUid: string | null;
  onQuickQuery: (word: string) => void;
  onPlaySong: (song: Song) => void;
  onOpenAudiobook?: (book: Song) => void;
  onToggleLove: (song: Song) => void;
  onDownload: (song: Song) => void;
  onOpenLyrics: (song: Song) => void;
  onOpenComments: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onOpenVideo: (video: VideoItem) => void;
  onOpenArtist: (artist: ArtistProfile) => void;
  onToggleFollowArtist: (artist: ArtistProfile) => void;
  onOpenBeat: (beat: Song) => void;
  onOpenPlaylist: (playlist: Playlist, autoPlay?: boolean) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onOpenMakhedama: () => void;
}

const FILTER_TABS: Array<{id: SearchFilterTab; label: string}> = [
  {id: 'all', label: 'All'},
  {id: 'songs', label: 'Songs'},
  {id: 'albums', label: 'Albums'},
  {id: 'audiobooks', label: 'Audiobooks'},
  {id: 'artists', label: 'Artists'},
];

const GENRES = [
  {label: 'Amapiano', query: 'Amapiano'},
  {label: 'Hip-Hop', query: 'Hip-Hop'},
  {label: 'Gospel', query: 'Gospel'},
  {label: 'Afrobeat', query: 'Afrobeat'},
  {label: 'Electronic', query: 'Electronic'},
  {label: 'Stories', query: 'Story'},
] as const;

export function SearchView({
  query,
  isOnline = true,
  offlineSongs = [],
  catalogSongs = [],
  audiobooks = [],
  songStatsMap = {},
  profilesMap = {},
  waitlistCounts = {},
  userProvince = 'Gauteng',
  matchedSongs,
  matchedBeats,
  matchedVideos,
  matchedArtists,
  matchedPlaylists,
  matchedMakhedama,
  currentSongId,
  isPlaying,
  downloadingIds,
  likedSongsIdSet,
  loveCounts,
  songPlaysMap,
  verifiedArtistNames,
  protectedLatestSongId,
  likeColor = 'gold',
  likeAnimation = 'pop',
  nowMs = Date.now(),
  offlineMeta,
  myFollowingIds,
  myFollowerIds,
  followBusy,
  currentProfileUid,
  onQuickQuery,
  onPlaySong,
  onOpenAudiobook,
  onToggleLove,
  onDownload,
  onOpenLyrics,
  onOpenComments,
  onDeleteSong,
  onOpenVideo,
  onOpenArtist,
  onToggleFollowArtist,
  onOpenBeat,
  onOpenPlaylist,
  onDeletePlaylist,
  onOpenMakhedama,
}: SearchViewProps) {
  const [filterTab, setFilterTab] = useState<SearchFilterTab>('all');
  const [selectedProvince, setSelectedProvince] = useState<string>(userProvince);

  const provinceChips = useMemo(() => {
    const ordered: string[] = [userProvince];
    for (const chip of SEARCH_PROVINCE_CHIPS_BASE) {
      if (!ordered.includes(chip)) {
        ordered.push(chip);
      }
    }
    return ordered;
  }, [userProvince]);

  const effectiveProvince = provinceChips.includes(selectedProvince)
    ? selectedProvince
    : userProvince;

  const trimmed = query.trim();
  const qLower = trimmed.toLowerCase();

  // STRICT OFFLINE SEARCH
  if (!isOnline) {
    const filteredOffline = offlineSongs.filter((item) => {
      const mType = item.mediaType === 'audiobook' ? 'audiobooks' : 'songs';
      if (filterTab !== 'all' && filterTab !== mType) return false;
      if (!qLower) return true;
      return (
        item.title.toLowerCase().includes(qLower) ||
        item.artist.toLowerCase().includes(qLower) ||
        (item.author || '').toLowerCase().includes(qLower) ||
        (item.narrator || '').toLowerCase().includes(qLower)
      );
    });

    return (
      <section aria-label="Offline Downloads Search" className="space-y-7">
        <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTER_TABS.map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`inline-flex h-[36px] shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[13px] font-semibold transition ${
                  active ? 'siba-gold-gradient text-black' : 'bg-[#161616] text-white hover:bg-[#222222]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <h2 className="text-[20px] font-bold leading-tight text-white">
          Offline Downloads ({filteredOffline.length})
        </h2>

        {filteredOffline.length === 0 ? (
          <div className="rounded-[16px] bg-[#161616] p-8 text-center">
            <p className="text-[15px] font-semibold text-white">
              {trimmed.length > 0 ? 'No results in your downloads' : 'No downloaded songs yet'}
            </p>
            <p className="mt-1 text-[13px] text-[#9E9EA6]">
              Only saved offline songs and audiobooks can be searched offline.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {filteredOffline.map((song, idx) => {
              const isLoved = likedSongsIdSet.has(song.id);
              const loveCount = loveCounts[song.id] ?? (isLoved ? 1 : 0);
              return (
                <SongRow
                  key={song.id}
                  song={song}
                  index={idx}
                  isActive={currentSongId === song.id}
                  isPlaying={isPlaying}
                  isDownloading={downloadingIds.has(song.id)}
                  isLoved={isLoved}
                  loveCount={loveCount}
                  playCount={songPlaysMap[song.id] ?? 0}
                  artistVerified={verifiedArtistNames.has(song.artist.toLowerCase())}
                  isLatestDrop={song.id === protectedLatestSongId}
                  likeColor={likeColor}
                  likeAnimation={likeAnimation}
                  nowMs={nowMs}
                  offlineInfo={offlineMeta.get(song.id)}
                  onPlay={onPlaySong}
                  onToggleLove={onToggleLove}
                  onDownload={onDownload}
                  onOpenLyrics={onOpenLyrics}
                  onOpenComments={onOpenComments}
                  onOpenBeat={onOpenBeat}
                  onDelete={onDeleteSong}
                />
              );
            })}
          </div>
        )}
        <div aria-hidden="true" className="h-24" />
      </section>
    );
  }

  const chartSource = catalogSongs.length > 0 ? catalogSongs : matchedSongs;
  const provinceChart = buildProvinceChart({
    songs: chartSource,
    province: effectiveProvince,
    songStatsMap,
    songPlaysMap,
    waitlistCounts,
    profilesMap,
    nowMs,
    limit: 5,
  });

  const saChart = buildProvinceChart({
    songs: chartSource,
    province: 'All SA',
    songStatsMap,
    songPlaysMap,
    waitlistCounts,
    profilesMap,
    nowMs,
    limit: 5,
  });

  const topAudiobooks = audiobooks.filter((b) => !b.isArchived).slice(0, 6);

  const musicMatches = matchedSongs.filter((s) => (s.mediaType ?? 'music') === 'music');
  const albumMatches = matchedSongs.filter(
    (s) => Boolean(s.album && s.album.trim()) || (s.genre || '').toLowerCase() === 'album',
  );
  const audiobookMatches = matchedSongs.filter((s) => s.mediaType === 'audiobook');

  const showMakhedama = (filterTab === 'all' || filterTab === 'audiobooks') && matchedMakhedama;
  const showPeople = (filterTab === 'all' || filterTab === 'artists') && matchedArtists.length > 0;
  const showBeats = (filterTab === 'all' || filterTab === 'songs') && matchedBeats.length > 0;
  const visibleSongs =
    filterTab === 'songs'
      ? musicMatches
      : filterTab === 'albums'
        ? albumMatches
        : filterTab === 'audiobooks'
          ? audiobookMatches
          : filterTab === 'artists'
            ? []
            : matchedSongs;
  const showSongs = visibleSongs.length > 0;
  const showVideos = filterTab === 'all' && matchedVideos.length > 0;
  const showPlaylists = (filterTab === 'all' || filterTab === 'albums') && matchedPlaylists.length > 0;

  const hasVisibleResult =
    showMakhedama || showPeople || showBeats || showSongs || showVideos || showPlaylists;

  return (
    <section aria-label="Discover" className="space-y-7 pb-24">
      {/* Filter chips — uniform 36px height */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTER_TABS.map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`inline-flex h-[36px] shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[13px] font-semibold transition active:scale-95 ${
                  active ? 'siba-gold-gradient text-black' : 'bg-[#161616] text-white hover:bg-[#222222]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Province chips */}
        {!trimmed && (
          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {provinceChips.map((prov) => {
              const active = prov === effectiveProvince;
              return (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setSelectedProvince(prov)}
                  className={`inline-flex h-[36px] shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[13px] font-semibold transition active:scale-95 ${
                    active ? 'siba-gold-gradient text-black' : 'bg-[#161616] text-white hover:bg-[#222222]'
                  }`}
                >
                  {prov}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* DISCOVER VIEW */}
      {!trimmed && (
        <div className="space-y-7">
          {/* Trending in [Province] (or Trending SA if empty) */}
          {(filterTab === 'all' || filterTab === 'songs' || filterTab === 'albums') &&
            provinceChart.items.length > 0 && (
              <section aria-label={provinceChart.heading} className="space-y-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
                    {provinceChart.heading}
                  </h2>
                  {provinceChart.isFallbackToSA && (
                    <span className="text-[12px] font-medium text-[#8E8E93]">All SA</span>
                  )}
                </div>
                <div className="divide-y divide-white/[0.06] rounded-[16px] bg-[#161616] px-4">
                  {provinceChart.items.map((song, idx) => {
                    const playingNow = currentSongId === song.id && isPlaying;
                    const plays = songPlaysMap[song.id] ?? songStatsMap[song.id]?.plays ?? 0;
                    const songProv = extractSongProvince(song, profilesMap) || 'South Africa';
                    return (
                      <button
                        key={`prov-${song.id}`}
                        type="button"
                        onClick={() => onPlaySong(song)}
                        className="flex w-full items-center gap-[14px] py-3 text-left transition hover:opacity-90"
                      >
                        <span className="font-numbers w-5 shrink-0 text-center text-[15px] font-bold text-[#8E8E93] tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[12px] bg-[#0A0A0A]">
                          <CoverArtwork
                            coverDataUrl={song.coverDataUrl}
                            alt={song.title}
                            watermarkSize="xs"
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-[15px] font-semibold leading-snug text-white">
                              {song.title}
                            </p>
                            <PlayingEqualizer isPlaying={playingNow} />
                          </div>
                          <p className="truncate text-[13px] text-[#9E9EA6]">{song.artist}</p>
                          <p className="font-numbers truncate text-[12px] text-[#8E8E93] tabular-nums">
                            {songProv} · {formatPlaysLabel(plays)}
                          </p>
                        </div>
                        <span className="siba-gold-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-black">
                          {playingNow ? (
                            <Pause className="h-4 w-4 fill-black" strokeWidth={1.75} />
                          ) : (
                            <Play className="ml-0.5 h-4 w-4 fill-black" strokeWidth={1.75} />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

          {/* Trending in South Africa — province under artist */}
          {(filterTab === 'all' || filterTab === 'songs' || filterTab === 'albums') &&
            effectiveProvince !== 'All SA' &&
            saChart.items.length > 0 && (
              <section aria-label="Trending in South Africa" className="space-y-3.5">
                <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
                  Trending in South Africa
                </h2>
                <div className="divide-y divide-white/[0.06] rounded-[16px] bg-[#161616] px-4">
                  {saChart.items.map((song, idx) => {
                    const playingNow = currentSongId === song.id && isPlaying;
                    const plays = songPlaysMap[song.id] ?? songStatsMap[song.id]?.plays ?? 0;
                    const songProv = extractSongProvince(song, profilesMap) || 'South Africa';
                    return (
                      <button
                        key={`sa-${song.id}`}
                        type="button"
                        onClick={() => onPlaySong(song)}
                        className="flex w-full items-center gap-[14px] py-3 text-left transition hover:opacity-90"
                      >
                        <span className="font-numbers w-5 shrink-0 text-center text-[15px] font-bold text-[#8E8E93] tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[12px] bg-[#0A0A0A]">
                          <CoverArtwork
                            coverDataUrl={song.coverDataUrl}
                            alt={song.title}
                            watermarkSize="xs"
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-[15px] font-semibold leading-snug text-white">
                              {song.title}
                            </p>
                            <PlayingEqualizer isPlaying={playingNow} />
                          </div>
                          <p className="truncate text-[13px] text-[#9E9EA6]">{song.artist}</p>
                          <p className="font-numbers truncate text-[12px] text-[#8E8E93] tabular-nums">
                            {songProv} · {formatPlaysLabel(plays)}
                          </p>
                        </div>
                        <span className="siba-gold-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-black">
                          {playingNow ? (
                            <Pause className="h-4 w-4 fill-black" strokeWidth={1.75} />
                          ) : (
                            <Play className="ml-0.5 h-4 w-4 fill-black" strokeWidth={1.75} />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

          {/* Genres — clean luxury #161616 grid */}
          {(filterTab === 'all' || filterTab === 'songs' || filterTab === 'albums') && (
            <section aria-label="Genres" className="space-y-3.5">
              <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
                Genres
              </h2>
              <div className="grid grid-cols-2 gap-[14px]">
                {GENRES.map((genre) => (
                  <button
                    key={genre.label}
                    type="button"
                    onClick={() => onQuickQuery(genre.query)}
                    className="flex min-h-[68px] items-center justify-between rounded-[16px] bg-[#161616] px-4 py-3.5 text-left transition hover:bg-[#202020] active:scale-[0.98]"
                  >
                    <span className="text-[15px] font-semibold text-white">{genre.label}</span>
                    <ChevronRight className="h-5 w-5 text-[#8E8E93]" strokeWidth={1.75} />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Top Audiobooks — portrait covers, #161616, NO lock on released */}
          {(filterTab === 'all' || filterTab === 'audiobooks') && topAudiobooks.length > 0 && (
            <section aria-label="Top Audiobooks" className="space-y-3.5">
              <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
                Top Audiobooks
              </h2>
              <div className="grid grid-cols-2 gap-[14px]">
                {topAudiobooks.map((book) => {
                  const chapters = book.chapters?.length || 1;
                  const isMakhedama =
                    book.id === 'makhedama-album' ||
                    book.title.trim().toUpperCase() === 'MAKHEDAMA';
                  const coverUrl =
                    !isMakhedama && typeof book.coverDataUrl === 'string' && book.coverDataUrl.trim()
                      ? book.coverDataUrl.trim()
                      : '';
                  return (
                    <button
                      key={`top-ab-${book.id}`}
                      type="button"
                      onClick={() => (onOpenAudiobook ? onOpenAudiobook(book) : onPlaySong(book))}
                      className="relative flex flex-col text-left transition active:scale-[0.98]"
                    >
                      {book.isPremiumOnly && (
                        <span className="siba-gold-gradient pointer-events-none absolute top-2.5 right-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full text-black">
                          <Crown className="h-4 w-4 fill-black" strokeWidth={1.75} />
                        </span>
                      )}
                      <div className="aspect-[2/3] w-full overflow-hidden rounded-[16px] bg-[#161616]">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={book.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <AudiobookCover
                            title={book.title}
                            author={book.author || book.artist}
                            isMakhedama={isMakhedama}
                            isLocked={false}
                            status="released"
                            topLabel="AUDIOBOOK"
                            className="h-full w-full rounded-[16px] shadow-none"
                          />
                        )}
                      </div>
                      <p className="mt-2.5 truncate text-[15px] font-semibold leading-snug text-white">
                        {book.title}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] text-[#9E9EA6]">
                        {book.author || book.artist}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[#8E8E93]">
                        <Headphones className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        <span>
                          {chapters} {chapters === 1 ? 'Chapter' : 'Chapters'}
                        </span>
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Search empty result */}
      {trimmed.length > 0 && !hasVisibleResult && (
        <div className="rounded-[16px] bg-[#161616] p-10 text-center">
          <p className="text-[15px] font-semibold text-white">No results found</p>
          <p className="mt-1 text-[13px] text-[#9E9EA6]">
            Try another song, artist, album, or audiobook.
          </p>
        </div>
      )}

      {showMakhedama && (
        <div className="space-y-3">
          <h2 className="text-[20px] font-bold text-white">Upcoming Audiobook</h2>
          <button
            type="button"
            onClick={onOpenMakhedama}
            className="flex w-full items-center gap-[14px] rounded-[16px] bg-[#161616] p-3 text-left transition hover:bg-[#202020]"
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-[#0A0A0A]">
              <img
                src="/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg"
                alt="MAKHEDAMA"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-white">
                <span>MAKHEDAMA</span>
                <Lock className="h-4 w-4 text-[#9E9EA6]" strokeWidth={1.75} />
              </p>
              <p className="mt-0.5 truncate text-[13px] text-[#9E9EA6]">
                Upcoming Audiobook
              </p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#8E8E93]" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {showPeople && (
        <div className="space-y-3">
          <h2 className="text-[20px] font-bold text-white">Artists</h2>
          <div className="divide-y divide-white/[0.06] rounded-[16px] bg-[#161616] px-4">
            {matchedArtists.map((artist) => {
              const targetUid = mapArtistIdToProfileId(artist.id);
              const isOwn = Boolean(currentProfileUid && currentProfileUid === targetUid);
              const relation = getFollowRelation(targetUid, myFollowingIds, myFollowerIds ?? new Set());
              const verified = isProfileVerified({
                uid: targetUid,
                isOwner: artist.isOwner,
                followersCount: artist.followersCount,
              });
              return (
                <div key={artist.id} className="flex min-h-[64px] items-center gap-[14px] py-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenArtist(artist)}
                    className="flex min-w-0 flex-1 items-center gap-[14px] text-left transition hover:opacity-90"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0A0A0A]">
                      {artist.imageUrl ? (
                        <img
                          src={artist.imageUrl}
                          alt={artist.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <User className="h-6 w-6 text-[#8E8E93]" strokeWidth={1.75} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[15px] font-semibold text-white">
                        <span className="truncate">{artist.name}</span>
                        {verified && <VerifiedBadge size="xs" variant="gold" />}
                      </p>
                      <p className="truncate text-[13px] text-[#9E9EA6]">
                        {artist.username ? `@${artist.username}` : artist.subtitle}
                        {typeof artist.followersCount === 'number'
                          ? ` · ${formatCompactCount(artist.followersCount)} followers`
                          : ''}
                      </p>
                    </div>
                  </button>

                  {!isOwn && (
                    <button
                      type="button"
                      disabled={followBusy}
                      onClick={() => onToggleFollowArtist(artist)}
                      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[12px] font-semibold transition disabled:opacity-60 ${
                        relation.isFollowing
                          ? 'bg-[#262626] text-white'
                          : 'bg-white text-black'
                      }`}
                    >
                      {relation.isFollowing ? (
                        <>
                          <Check className="h-4 w-4" strokeWidth={1.75} />
                          <span>{relation.label}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4" strokeWidth={1.75} />
                          <span>{relation.label}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showBeats && (
        <div className="space-y-3">
          <h2 className="text-[20px] font-bold text-white">Beats</h2>
          <div className="space-y-3">
            {matchedBeats.map((beat) => {
              const isTrackPlaying = currentSongId === beat.id && isPlaying;
              const isDownloading = downloadingIds.has(beat.id);
              const isDownloaded = offlineMeta.has(beat.id);
              const producerName = beat.producers || beat.artist || 'Producer';

              return (
                <div
                  key={beat.id}
                  className="flex items-center gap-[14px] rounded-[16px] bg-[#161616] p-3"
                >
                  <button
                    type="button"
                    onClick={() => onPlaySong(beat)}
                    aria-label={isTrackPlaying ? `Pause ${beat.title}` : `Play ${beat.title}`}
                    className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-[#0A0A0A]"
                  >
                    <CoverArtwork
                      coverDataUrl={beat.coverDataUrl}
                      alt={beat.title}
                      watermarkSize="xs"
                      className="h-full w-full"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                      {isTrackPlaying ? (
                        <Pause className="h-5 w-5 fill-white" strokeWidth={1.75} />
                      ) : (
                        <Play className="h-5 w-5 fill-white" strokeWidth={1.75} />
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenBeat(beat)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-[15px] font-semibold text-white">{beat.title}</p>
                    <p className="truncate text-[13px] text-[#9E9EA6]">{producerName}</p>
                    <p className="truncate text-[12px] text-[#8E8E93]">
                      {beat.beatPrice || 'FREE'}
                      {beat.bpm ? ` · ${beat.bpm} BPM` : ''}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isDownloading}
                      onClick={() => onDownload(beat)}
                      aria-label={`Download ${beat.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-[#9E9EA6] hover:text-white"
                    >
                      {isDownloading ? (
                        <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.75} />
                      ) : isDownloaded ? (
                        <Check className="h-5 w-5 text-white" strokeWidth={1.75} />
                      ) : (
                        <Download className="h-5 w-5" strokeWidth={1.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBeat(beat)}
                      aria-label={`Message producer about ${beat.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-[#9E9EA6] hover:text-white"
                    >
                      <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showSongs && (
        <div className="space-y-3">
          <h2 className="text-[20px] font-bold text-white">
            {filterTab === 'audiobooks'
              ? 'Audiobooks'
              : filterTab === 'albums'
                ? 'Albums'
                : 'Songs'}
          </h2>
          <div className="divide-y divide-white/[0.06]">
            {visibleSongs.map((song, idx) => {
              const isLoved = likedSongsIdSet.has(song.id);
              const loveCount = loveCounts[song.id] ?? (isLoved ? 1 : 0);
              return (
                <SongRow
                  key={song.id}
                  song={song}
                  index={idx}
                  isActive={currentSongId === song.id}
                  isPlaying={isPlaying}
                  isDownloading={downloadingIds.has(song.id)}
                  isLoved={isLoved}
                  loveCount={loveCount}
                  playCount={songPlaysMap[song.id] ?? 0}
                  artistVerified={verifiedArtistNames.has(song.artist.toLowerCase())}
                  isLatestDrop={song.id === protectedLatestSongId}
                  likeColor={likeColor}
                  likeAnimation={likeAnimation}
                  nowMs={nowMs}
                  offlineInfo={offlineMeta.get(song.id)}
                  onPlay={
                    song.mediaType === 'audiobook' && onOpenAudiobook
                      ? onOpenAudiobook
                      : onPlaySong
                  }
                  onToggleLove={onToggleLove}
                  onDownload={onDownload}
                  onOpenLyrics={onOpenLyrics}
                  onOpenComments={onOpenComments}
                  onOpenBeat={onOpenBeat}
                  onDelete={onDeleteSong}
                />
              );
            })}
          </div>
        </div>
      )}

      {showVideos && (
        <div className="space-y-3">
          <h2 className="text-[20px] font-bold text-white">Videos</h2>
          <div className="divide-y divide-white/[0.06] rounded-[16px] bg-[#161616] px-4">
            {matchedVideos.map((video) => (
              <button
                key={video.id}
                type="button"
                onClick={() => onOpenVideo(video)}
                className="flex min-h-[60px] w-full items-center gap-[14px] py-2.5 text-left transition hover:opacity-90"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#0A0A0A] text-white">
                  <Film className="h-6 w-6" strokeWidth={1.75} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-white">{video.title}</p>
                  <p className="truncate text-[13px] text-[#9E9EA6]">
                    {video.artist || 'SibaTune'} · Video
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#8E8E93]" strokeWidth={1.75} />
              </button>
            ))}
          </div>
        </div>
      )}

      {showPlaylists && (
        <div className="space-y-3">
          <h2 className="text-[20px] font-bold text-white">Playlists</h2>
          <div>
            {matchedPlaylists.map((pl) => (
              <PlaylistRow
                key={pl.id}
                playlist={pl}
                songCount={pl.songIds.length}
                isSystemPlaylist={pl.id === 'liked-songs-auto'}
                onPlay={(target) => onOpenPlaylist(target, true)}
                onOpen={(target) => onOpenPlaylist(target, false)}
                onDelete={onDeletePlaylist}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
