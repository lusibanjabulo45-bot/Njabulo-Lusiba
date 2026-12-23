import {
  Check,
  ChevronRight,
  Disc3,
  Download,
  Film,
  Loader2,
  Lock,
  MessageCircle,
  Pause,
  Play,
  User,
  UserPlus,
} from 'lucide-react';
import {useState} from 'react';
import {formatCompactCount, isProfileVerified, mapArtistIdToProfileId} from '../data/socialSeed';
import type {ArtistProfile, Playlist, Song, VideoItem} from '../types/music';
import type {LikeAnimationOption, LikeColorOption} from '../types/studioStyle';
import {getFollowRelation} from '../utils/followUtils';
import {CoverArtwork} from './CoverArtwork';
import {ElectricALogo} from './ElectricALogo';
import {PlaylistRow} from './PlaylistRow';
import {SongRow} from './SongRow';
import {VerifiedBadge} from './VerifiedBadge';

type SearchFilterTab = 'all' | 'songs' | 'people' | 'beats' | 'playlists';

interface SearchViewProps {
  query: string;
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
  {id: 'people', label: 'People'},
  {id: 'beats', label: 'Beats'},
  {id: 'playlists', label: 'Playlists'},
];

const DEFAULT_QUICK_TAGS = ['Amapiano', 'Hip Hop', 'Afro House', 'Afrobeats', 'Gospel', 'RnB'];

export function SearchView({
  query,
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
  nowMs,
  offlineMeta,
  myFollowingIds,
  myFollowerIds,
  popularTags,
  followBusy,
  currentProfileUid,
  onQuickQuery,
  onPlaySong,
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

  const trimmed = query.trim();

  const showMakhedama = filterTab === 'all' && matchedMakhedama;
  const showPeople = (filterTab === 'all' || filterTab === 'people') && matchedArtists.length > 0;
  const showBeats = (filterTab === 'all' || filterTab === 'beats') && matchedBeats.length > 0;
  const showSongs = (filterTab === 'all' || filterTab === 'songs') && matchedSongs.length > 0;
  const showVideos = filterTab === 'all' && matchedVideos.length > 0;
  const showPlaylists =
    (filterTab === 'all' || filterTab === 'playlists') && matchedPlaylists.length > 0;

  const hasVisibleResult =
    showMakhedama || showPeople || showBeats || showSongs || showVideos || showPlaylists;

  return (
    <section aria-label="Search Results" className="space-y-5">
      {/* Search Filter Tabs: All / Songs / People / Beats / Playlists */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => {
          const active = filterTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full border px-4 py-1 text-xs font-bold transition ${
                active
                  ? 'border-[#FFD700] bg-[#F5BE3F] text-black shadow-[0_0_12px_rgba(245,190,63,0.35)]'
                  : 'border-white/15 bg-[#121212] text-white/80 hover:border-[#F5BE3F]/60'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {!trimmed && (
        <div>
          <h2 className="mb-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#F5BE3F]">
            POPULAR SEARCHES
          </h2>
          <div className="flex flex-wrap gap-2">
            {(popularTags && popularTags.length > 0 ? popularTags : DEFAULT_QUICK_TAGS).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onQuickQuery(tag)}
                className="min-h-[38px] rounded-full border border-white/15 bg-[#101010] px-4 py-1.5 text-xs font-bold text-white transition hover:border-[#F5BE3F] hover:text-[#F5BE3F]"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {trimmed.length > 0 && !hasVisibleResult && (
        <div className="rounded-2xl border border-white/15 bg-[#0D0D0D] p-10 text-center">
          <p className="text-base font-extrabold tracking-wide text-[#F5BE3F]">Online Coming Soon</p>
        </div>
      )}

      {showMakhedama && (
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
            MAKHEDAMA · UPCOMING ALBUM &amp; SONG TEASER
          </h2>
          <button
            type="button"
            onClick={onOpenMakhedama}
            className="flex w-full items-center gap-3.5 rounded-2xl border border-[#FF2626]/40 bg-[#120909] p-3 text-left transition hover:border-[#F5BE3F]"
          >
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black">
              <img
                src="/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg"
                alt="MAKHEDAMA"
                className="h-full w-full object-cover object-top blur-[1.5px]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 text-sm font-extrabold text-white">
                <span>MAKHEDAMA</span>
                <Lock className="h-3.5 w-3.5 text-[#F5BE3F]" />
              </p>
              <p className="mt-0.5 truncate text-xs text-[#F5BE3F]">
                Upcoming Album · Tap to open
              </p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-white/60" />
          </button>
        </div>
      )}

      {/* People (Artists & Fans on SibaTune with Follow Button) */}
      {showPeople && (
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
            PEOPLE ({matchedArtists.length})
          </h2>
          <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-[#0B0B0B] px-3">
            {matchedArtists.map((artist) => {
              const targetUid = mapArtistIdToProfileId(artist.id);
              const isOwn = Boolean(currentProfileUid && currentProfileUid === targetUid);
              const relation = getFollowRelation(targetUid, myFollowingIds, myFollowerIds ?? new Set());
              const isOutlineStyle = relation.isFollowing;
              const verified = isProfileVerified({
                uid: targetUid,
                isOwner: artist.isOwner,
                followersCount: artist.followersCount,
              });
              return (
                <div key={artist.id} className="flex min-h-[64px] items-center gap-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenArtist(artist)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left transition hover:opacity-90"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F5BE3F]/40 bg-black">
                      {artist.imageUrl ? (
                        <img
                          src={artist.imageUrl}
                          alt={artist.name}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <User className="h-5 w-5 text-[#F5BE3F]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-white">
                        <span className="truncate">{artist.name}</span>
                        {verified && <VerifiedBadge size="xs" variant="gold" />}
                        {relation.showFollowsYouBadge && (
                          <span className="shrink-0 rounded-full border border-[#FFD700]/45 bg-[#FFD700]/15 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-[#FFD700]">
                            Follows You
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-[#F5BE3F]">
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
                      className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-extrabold tracking-wider transition disabled:opacity-60 ${
                        isOutlineStyle
                          ? 'border border-[#F5BE3F] bg-black text-[#F5BE3F] hover:bg-[#F5BE3F]/15'
                          : 'bg-[#F5BE3F] text-black gold-btn-glow'
                      }`}
                    >
                      {relation.isMutual ? (
                        <span>{relation.label}</span>
                      ) : relation.isFollowing ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>{relation.label}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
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

      {/* Beats Marketplace */}
      {showBeats && (
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
            BEATS ({matchedBeats.length})
          </h2>
          <div className="space-y-2.5">
            {matchedBeats.map((beat) => {
              const isActive = currentSongId === beat.id;
              const isTrackPlaying = isActive && isPlaying;
              const isDownloading = downloadingIds.has(beat.id);
              const isDownloaded = offlineMeta.has(beat.id);
              const beatPrice = beat.beatPrice || 'FREE';
              const producerName = beat.producers || beat.artist || 'Producer';

              return (
                <div
                  key={beat.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#F5BE3F]/30 bg-[#0D0D0D] p-3 transition hover:border-[#F5BE3F]"
                >
                  <button
                    type="button"
                    onClick={() => onPlaySong(beat)}
                    aria-label={isTrackPlaying ? `Pause ${beat.title}` : `Play ${beat.title}`}
                    className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#F5BE3F]/50 bg-black"
                  >
                    <CoverArtwork
                      coverDataUrl={beat.coverDataUrl}
                      alt={beat.title}
                      watermarkSize="xs"
                      className="h-full w-full"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-[#F5BE3F]">
                      {isTrackPlaying ? (
                        <Pause className="h-5 w-5 fill-current" />
                      ) : (
                        <Play className="h-5 w-5 fill-current" />
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenBeat(beat)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-extrabold text-white">{beat.title}</p>
                      <span className="shrink-0 rounded-full bg-[#F5BE3F] px-2 py-0.5 text-[10px] font-black text-black">
                        {beatPrice}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-white/70">
                      Prod. by <span className="text-[#F5BE3F]">{producerName}</span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-[#FFD700]">
                      {beat.genre || 'Amapiano'}
                      {beat.bpm ? ` · ${beat.bpm} BPM` : ''}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isDownloading}
                      onClick={() => onDownload(beat)}
                      aria-label={`Download ${beat.title}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                        isDownloaded
                          ? 'border-[#22C55E]/60 bg-[#22C55E]/15 text-[#22C55E]'
                          : 'border-white/15 bg-black text-[#F5BE3F] hover:border-[#F5BE3F]'
                      }`}
                    >
                      {isDownloading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isDownloaded ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenBeat(beat)}
                      aria-label={`View beat details for ${beat.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#FFD700]/55 bg-[#141006] text-[#FFD700] hover:bg-[#FFD700]/20"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Songs in SibaTune */}
      {showSongs && (
        <div>
          <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
            SONGS ({matchedSongs.length})
          </h2>
          <div className="divide-y divide-white/[0.06]">
            {matchedSongs.map((song, idx) => {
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
        </div>
      )}

      {/* Videos */}
      {showVideos && (
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
            VIDEOS ({matchedVideos.length})
          </h2>
          <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-[#0B0B0B] px-3">
            {matchedVideos.map((video) => (
              <button
                key={video.id}
                type="button"
                onClick={() => onOpenVideo(video)}
                className="flex min-h-[60px] w-full items-center gap-3.5 py-2.5 text-left transition hover:bg-white/[0.03]"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#F5BE3F]/35 bg-black text-[#F5BE3F]">
                  <Film className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-white">{video.title}</p>
                  <p className="truncate text-xs text-white/65">
                    {video.artist || 'SibaTune'} · Video
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-white/50" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Playlists */}
      {showPlaylists && (
        <div>
          <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
            PLAYLISTS ({matchedPlaylists.length})
          </h2>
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

      {!trimmed && (
        <div className="flex items-center gap-3.5 rounded-2xl border border-[#FFD700]/25 bg-[#0A0A0A] p-3.5">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#FFD700]/30 bg-black">
            <ElectricALogo compact className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-bold text-white">
              <Disc3 className="h-4 w-4 text-[#F5BE3F]" />
              <span>Search SibaTune</span>
            </p>
            <p className="mt-0.5 text-xs text-white/60">
              Find songs, artists, albums, beats, and playlists uploaded across SibaTune.
            </p>
          </div>
        </div>
      )}

      <div aria-hidden="true" className="h-24" />
    </section>
  );
}
