import {ChevronRight, Disc3, Film, Globe, Loader2, Lock, User} from 'lucide-react';
import {formatCompactCount, isProfileVerified} from '../data/socialSeed';
import type {ArtistProfile, Playlist, Song, VideoItem} from '../types/music';
import {ElectricALogo} from './ElectricALogo';
import {PlaylistRow} from './PlaylistRow';
import {SongRow} from './SongRow';
import {VerifiedBadge} from './VerifiedBadge';

interface SearchViewProps {
  query: string;
  isSearchingOnline: boolean;
  isOnline: boolean;
  matchedSongs: Song[];
  matchedVideos: VideoItem[];
  matchedArtists: ArtistProfile[];
  matchedPlaylists: Playlist[];
  matchedMakhedama: boolean;
  onlineSongs: Song[];
  currentSongId: string | null;
  isPlaying: boolean;
  downloadingIds: Set<string>;
  likedSongsIdSet: Set<string>;
  loveCounts: Record<string, number>;
  songPlaysMap: Record<string, number>;
  verifiedArtistNames: Set<string>;
  protectedLatestSongId?: string;
  offlineMeta: Map<string, {sizeBytes: number; fileName: string; savedAt: number}>;
  onQuickQuery: (word: string) => void;
  onPlaySong: (song: Song) => void;
  onToggleLove: (song: Song) => void;
  onDownload: (song: Song) => void;
  onAttachFile: (song: Song) => void;
  onOpenLyrics: (song: Song) => void;
  onOpenComments: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onOpenVideo: (video: VideoItem) => void;
  onOpenArtist: (artist: ArtistProfile) => void;
  onOpenPlaylist: (playlist: Playlist, autoPlay?: boolean) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onOpenMakhedama: () => void;
}

const QUICK_TAGS = ['Makhedama', 'Luxury Lifestyle', 'Aybullo', 'Imali', 'Udlala Ngam'];

export function SearchView({
  query,
  isSearchingOnline,
  isOnline,
  matchedSongs,
  matchedVideos,
  matchedArtists,
  matchedPlaylists,
  matchedMakhedama,
  onlineSongs,
  currentSongId,
  isPlaying,
  downloadingIds,
  likedSongsIdSet,
  loveCounts,
  songPlaysMap,
  verifiedArtistNames,
  protectedLatestSongId,
  offlineMeta,
  onQuickQuery,
  onPlaySong,
  onToggleLove,
  onDownload,
  onAttachFile,
  onOpenLyrics,
  onOpenComments,
  onDeleteSong,
  onOpenVideo,
  onOpenArtist,
  onOpenPlaylist,
  onDeletePlaylist,
  onOpenMakhedama,
}: SearchViewProps) {
  const trimmed = query.trim();
  const hasAnyResult =
    matchedMakhedama ||
    matchedSongs.length > 0 ||
    matchedVideos.length > 0 ||
    matchedArtists.length > 0 ||
    matchedPlaylists.length > 0 ||
    onlineSongs.length > 0;

  return (
    <section aria-label="Search Results" className="space-y-6">
      {!trimmed && (
        <div>
          <h2 className="mb-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#F5BE3F]">
            POPULAR SEARCHES
          </h2>
          <div className="flex flex-wrap gap-2">
            {QUICK_TAGS.map((tag) => (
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

      {trimmed.length >= 2 && isSearchingOnline && (
        <div className="flex items-center gap-2 text-xs font-semibold text-[#F5BE3F]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Searching online for &quot;{trimmed}&quot;...</span>
        </div>
      )}

      {trimmed.length > 0 && !isSearchingOnline && !hasAnyResult && (
        <div className="rounded-2xl border border-white/15 bg-[#0D0D0D] p-8 text-center">
          <p className="text-base font-extrabold text-white">
            No results found for {trimmed}
          </p>
          <p className="mt-2 text-xs text-white/60">
            Try searching for Aybullo, Makhedama, Luxury Lifestyle, Imali, Nombuso, or any song online.
          </p>
          <button
            type="button"
            onClick={() => onQuickQuery('')}
            className="mt-4 min-h-[42px] rounded-full bg-[#F5BE3F] px-5 py-2 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
          >
            CLEAR SEARCH
          </button>
        </div>
      )}

      {matchedMakhedama && (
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
                AYBULLO · Upcoming Album (18 Tracks) · Tap to open
              </p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-white/60" />
          </button>
        </div>
      )}

      {/* Artists & Fan Profiles */}
      {matchedArtists.length > 0 && (
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
            ARTISTS &amp; PROFILES
          </h2>
          <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-[#0B0B0B] px-3">
            {matchedArtists.map((artist) => {
              const verified = isProfileVerified({
                uid: artist.id,
                isOwner: artist.isOwner,
                followersCount: artist.followersCount,
              });
              return (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => onOpenArtist(artist)}
                  className="flex min-h-[62px] w-full items-center gap-3.5 py-2.5 text-left transition hover:bg-white/[0.03]"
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
                    <p className="flex items-center gap-1.5 truncate text-sm font-bold text-white">
                      <span className="truncate">{artist.name}</span>
                      {verified && <VerifiedBadge size="xs" />}
                    </p>
                    <p className="truncate text-xs text-[#F5BE3F]">
                      {artist.username ? `@${artist.username}` : artist.subtitle}
                      {typeof artist.followersCount === 'number'
                        ? ` · ${formatCompactCount(artist.followersCount)} followers`
                        : ''}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-white/50" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Local Songs, Beats & LUXURY LIFESTYLE */}
      {matchedSongs.length > 0 && (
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
                  offlineInfo={offlineMeta.get(song.id)}
                  onPlay={onPlaySong}
                  onToggleLove={onToggleLove}
                  onDownload={onDownload}
                  onAttachFile={onAttachFile}
                  onOpenLyrics={onOpenLyrics}
                  onOpenComments={onOpenComments}
                  onDelete={onDeleteSong}
                />
              );
            })}
          </div>
        </div>
      )}

      {matchedVideos.length > 0 && (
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
                    {video.artist || 'AYBULLO'} · Video
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-white/50" />
              </button>
            ))}
          </div>
        </div>
      )}

      {matchedPlaylists.length > 0 && (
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

      {trimmed.length >= 2 && isOnline && onlineSongs.length > 0 && (
        <div>
          <h2 className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#00D4FF]">
            <Globe className="h-3.5 w-3.5" />
            <span>ONLINE SONGS ({onlineSongs.length})</span>
          </h2>
          <div className="divide-y divide-white/[0.06]">
            {onlineSongs.map((song, idx) => {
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
                  offlineInfo={offlineMeta.get(song.id)}
                  onPlay={onPlaySong}
                  onToggleLove={onToggleLove}
                  onDownload={onDownload}
                  onAttachFile={onAttachFile}
                  onOpenLyrics={onOpenLyrics}
                  onOpenComments={onOpenComments}
                  onDelete={onDeleteSong}
                />
              );
            })}
          </div>
        </div>
      )}

      {!trimmed && (
        <div className="flex items-center gap-3.5 rounded-2xl border border-[#00D4FF]/20 bg-[#0A0A0A] p-3.5">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#00D4FF]/25 bg-black">
            <ElectricALogo compact className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-bold text-white">
              <Disc3 className="h-4 w-4 text-[#F5BE3F]" />
              <span>Live Global &amp; Local Search</span>
            </p>
            <p className="mt-0.5 text-xs text-white/60">
              Type any song, artist, user, video, Makhedama, or Luxury Lifestyle above.
            </p>
          </div>
        </div>
      )}

      <div aria-hidden="true" className="h-24" />
    </section>
  );
}
