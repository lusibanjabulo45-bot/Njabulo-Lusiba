import {
  Bell,
  Camera,
  Check,
  Edit3,
  ExternalLink,
  Film,
  Heart,
  Lock,
  LogIn,
  LogOut,
  Music,
  User,
  UserPlus,
} from 'lucide-react';
import {formatCompactCount, isProfileVerified} from '../data/socialSeed';
import type {ArtistProfile, SocialProfile, Song, VideoItem} from '../types/music';
import {BookMeView} from './BookMeView';
import {SongRow} from './SongRow';
import {VerifiedBadge} from './VerifiedBadge';
import {getYouTubeEmbedUrl} from './VideosView';

interface ArtistDetailViewProps {
  artist: ArtistProfile;
  socialProfile?: SocialProfile;
  songs: Song[];
  videos: VideoItem[];
  currentSongId: string | null;
  isPlaying: boolean;
  downloadingIds: Set<string>;
  likedSongsIdSet: Set<string>;
  loveCounts: Record<string, number>;
  songPlaysMap: Record<string, number>;
  isFollowing: boolean;
  followBusy: boolean;
  isOwnProfile: boolean;
  protectedLatestSongId?: string;
  offlineMeta: Map<string, {sizeBytes: number; fileName: string; savedAt: number}>;
  onToggleFollow: () => void;
  onOpenEditProfile: () => void;
  onOpenFollowList: (kind: 'followers' | 'following') => void;
  onPlaySong: (song: Song) => void;
  onToggleLove: (song: Song) => void;
  onDownload: (song: Song) => void;
  onAttachFile: (song: Song) => void;
  onOpenLyrics: (song: Song) => void;
  onOpenComments: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onOpenVideo: (video: VideoItem) => void;
  onOpenMakhedama: () => void;
}

export function ArtistDetailView({
  artist,
  socialProfile,
  songs,
  videos,
  currentSongId,
  isPlaying,
  downloadingIds,
  likedSongsIdSet,
  loveCounts,
  songPlaysMap,
  isFollowing,
  followBusy,
  isOwnProfile,
  protectedLatestSongId,
  offlineMeta,
  onToggleFollow,
  onOpenEditProfile,
  onOpenFollowList,
  onPlaySong,
  onToggleLove,
  onDownload,
  onAttachFile,
  onOpenLyrics,
  onOpenComments,
  onDeleteSong,
  onOpenVideo,
  onOpenMakhedama,
}: ArtistDetailViewProps) {
  const displayName = socialProfile?.displayName || artist.name;
  const username = socialProfile?.username || artist.username || artist.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const bio = socialProfile?.bio ?? artist.bio;
  const photoUrl = socialProfile?.photoUrl || artist.imageUrl;
  const followersCount = socialProfile?.followersCount ?? artist.followersCount ?? 0;
  const followingCount = socialProfile?.followingCount ?? artist.followingCount ?? 0;
  const monthlyListeners = socialProfile?.monthlyListeners ?? artist.monthlyListeners ?? 0;
  const totalPlays = socialProfile?.totalPlays ?? artist.totalPlays ?? 0;
  const totalSongs = Math.max(socialProfile?.songsCount ?? artist.songsCount ?? 0, songs.length);

  const isAybullo =
    displayName.toLowerCase().includes('aybullo') || socialProfile?.isOwner || artist.isOwner;
  const isVerified = isProfileVerified({
    uid: socialProfile?.uid ?? artist.id,
    isOwner: Boolean(socialProfile?.isOwner || artist.isOwner),
    followersCount,
  });

  return (
    <section aria-label={`Profile ${displayName}`} className="space-y-6">
      <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-[#0D0D0D] p-6 text-center">
        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-[#F5BE3F] bg-black shadow-xl">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={displayName}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <User className="h-12 w-12 text-[#F5BE3F]" />
          )}
        </div>

        <h1 className="mt-4 flex items-center justify-center gap-1.5 text-2xl font-extrabold tracking-wide text-white">
          <span>{displayName}</span>
          {isVerified && <VerifiedBadge size="md" />}
        </h1>
        <p className="mt-0.5 text-xs font-bold text-[#F5BE3F]">@{username}</p>

        {/* Followers & Following Counts (Clickable) */}
        <div className="mt-4 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => onOpenFollowList('followers')}
            className="text-center transition hover:opacity-80"
          >
            <p className="font-mono-tabular text-lg font-extrabold text-white">
              {formatCompactCount(followersCount)}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
              Followers
            </p>
          </button>

          <div className="h-7 w-px bg-white/15" />

          <button
            type="button"
            onClick={() => onOpenFollowList('following')}
            className="text-center transition hover:opacity-80"
          >
            <p className="font-mono-tabular text-lg font-extrabold text-white">
              {formatCompactCount(followingCount)}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
              Following
            </p>
          </button>
        </div>

        {/* FOLLOW / FOLLOWING or EDIT PROFILE button */}
        <div className="mt-4 w-full max-w-xs">
          {isOwnProfile ? (
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#F5BE3F] bg-black px-5 py-2 text-xs font-extrabold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
            >
              <Edit3 className="h-4 w-4" />
              <span>EDIT PROFILE</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={followBusy}
              onClick={onToggleFollow}
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-2 text-xs font-extrabold tracking-wider transition disabled:opacity-60 ${
                isFollowing
                  ? 'border border-[#F5BE3F] bg-black text-[#F5BE3F] hover:bg-[#F5BE3F]/15'
                  : 'bg-[#F5BE3F] text-black gold-btn-glow hover:bg-[#FFD05B]'
              }`}
            >
              {isFollowing ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>FOLLOWING</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>FOLLOW</span>
                </>
              )}
            </button>
          )}
        </div>

        {bio && (
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80">{bio}</p>
        )}

        {/* Music Stats: Monthly Listeners, Total Plays, Total Songs */}
        <div className="mt-5 grid w-full grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
          <div>
            <p className="font-mono-tabular text-base font-extrabold text-[#F5BE3F]">
              {formatCompactCount(monthlyListeners)}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
              Monthly Listeners
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-base font-extrabold text-white">
              {formatCompactCount(totalPlays)}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
              Total Plays
            </p>
          </div>
          <div>
            <p className="font-mono-tabular text-base font-extrabold text-white">
              {formatCompactCount(totalSongs)}
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
              Total Songs
            </p>
          </div>
        </div>
      </div>

      {isAybullo && (
        <button
          type="button"
          onClick={onOpenMakhedama}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#FF2626]/40 bg-[#120909] p-4 text-left transition hover:border-[#F5BE3F]"
        >
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F5BE3F]">
              <Lock className="h-3.5 w-3.5" />
              <span>UPCOMING ALBUM</span>
            </p>
            <p className="mt-0.5 text-base font-extrabold text-white">MAKHEDAMA · 18 Tracks</p>
          </div>
          <span className="rounded-full bg-[#F5BE3F] px-3.5 py-1.5 text-xs font-extrabold text-black">
            VIEW
          </span>
        </button>
      )}

      <div>
        <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
          SONGS ({songs.length})
        </h2>
        {songs.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#0B0B0B] p-4 text-xs text-white/60">
            No songs published under this profile yet.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {songs.map((song, idx) => {
              const isLoved = likedSongsIdSet.has(song.id);
              return (
                <SongRow
                  key={song.id}
                  song={song}
                  index={idx}
                  isActive={currentSongId === song.id}
                  isPlaying={isPlaying}
                  isDownloading={downloadingIds.has(song.id)}
                  isLoved={isLoved}
                  loveCount={loveCounts[song.id] ?? (isLoved ? 1 : 0)}
                  playCount={songPlaysMap[song.id] ?? 0}
                  artistVerified={isVerified}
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
        )}
      </div>

      {videos.length > 0 && (
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
            VIDEOS ({videos.length})
          </h2>
          <div className="space-y-2.5">
            {videos.map((video) => (
              <button
                key={video.id}
                type="button"
                onClick={() => onOpenVideo(video)}
                className="flex w-full items-center gap-3 rounded-xl border border-white/15 bg-[#0B0B0B] p-3 text-left transition hover:border-[#F5BE3F]"
              >
                <Film className="h-5 w-5 shrink-0 text-[#F5BE3F]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-white">{video.title}</p>
                  <p className="truncate text-xs text-white/60">{video.artist || displayName}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div aria-hidden="true" className="h-20" />
    </section>
  );
}

interface VideoDetailViewProps {
  video: VideoItem;
}

export function VideoDetailView({video}: VideoDetailViewProps) {
  const ytEmbed = getYouTubeEmbedUrl(video.url);
  const isDirectMp4 = /\.(mp4|webm|mov)(\?.*)?$/i.test(video.url);

  return (
    <section aria-label={video.title} className="space-y-5">
      <div className="rounded-2xl border border-white/15 bg-[#0D0D0D] p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#F5BE3F]/40 bg-black text-[#F5BE3F]">
            <Film className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-extrabold text-white">{video.title}</h1>
            <p className="text-xs font-semibold text-[#F5BE3F]">{video.artist || 'AYBULLO'}</p>
          </div>
        </div>

        {ytEmbed ? (
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/15 bg-black">
            <iframe
              src={ytEmbed}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        ) : isDirectMp4 ? (
          <div className="overflow-hidden rounded-xl border border-white/15 bg-black">
            <video src={video.url} controls autoPlay playsInline className="w-full" />
          </div>
        ) : (
          <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-white/15 bg-black p-6 text-center">
            <Film className="h-12 w-12 text-[#F5BE3F]" />
            <p className="mt-3 text-sm font-bold text-white">{video.title}</p>
            <p className="mt-1 text-xs text-white/60">
              Tap below to watch this official video externally.
            </p>
          </div>
        )}

        <a
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] px-5 py-3 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
        >
          <ExternalLink className="h-4 w-4" />
          <span>OPEN VIDEO IN PLAYER / YOUTUBE</span>
        </a>
      </div>

      <div aria-hidden="true" className="h-16" />
    </section>
  );
}

interface ProfileViewProps {
  isLoggedIn: boolean;
  authReady: boolean;
  currentProfile: SocialProfile | null;
  songsCount: number;
  beatsCount: number;
  likedCount: number;
  offlineCount: number;
  notificationsEnabled: boolean;
  onOpenAuth: () => void;
  onGoogleQuickLogin: () => void;
  onOpenEditProfile: () => void;
  onLogout: () => void;
  onOpenFollowList: (profile: SocialProfile, kind: 'followers' | 'following') => void;
  onEnableNotifications: () => void;
  onOpenLikedSongs: () => void;
  onOpenBeats: () => void;
  onOpenMakhedama: () => void;
}

export function ProfileView({
  isLoggedIn,
  authReady,
  currentProfile,
  songsCount,
  beatsCount,
  likedCount,
  offlineCount,
  notificationsEnabled,
  onOpenAuth,
  onGoogleQuickLogin,
  onOpenEditProfile,
  onLogout,
  onOpenFollowList,
  onEnableNotifications,
  onOpenLikedSongs,
  onOpenBeats,
  onOpenMakhedama,
}: ProfileViewProps) {
  const verified = currentProfile ? isProfileVerified(currentProfile) : false;

  return (
    <div className="space-y-6">
      {/* Social Account Card */}
      {isLoggedIn && currentProfile ? (
        <section
          aria-label="My Profile"
          className="rounded-2xl border border-white/10 bg-[#0D0D0D] p-5 text-center"
        >
          <button
            type="button"
            onClick={onOpenEditProfile}
            aria-label="Change profile picture"
            className="group relative mx-auto block h-24 w-24"
          >
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-[#F5BE3F] bg-black shadow-lg">
              {currentProfile.photoUrl ? (
                <img
                  src={currentProfile.photoUrl}
                  alt={currentProfile.displayName}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <User className="h-10 w-10 text-[#F5BE3F]" />
              )}
            </div>
            <span className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full border border-black bg-[#F5BE3F] text-black">
              <Camera className="h-3.5 w-3.5" />
            </span>
          </button>

          <h1 className="mt-3 flex items-center justify-center gap-1.5 text-2xl font-extrabold tracking-wide text-white">
            <span>{currentProfile.displayName}</span>
            {verified && <VerifiedBadge size="md" />}
          </h1>
          <p className="mt-0.5 text-xs font-bold text-[#F5BE3F]">@{currentProfile.username}</p>

          {currentProfile.bio ? (
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-white/80">
              {currentProfile.bio}
            </p>
          ) : (
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="mt-2 text-xs font-semibold text-white/50 underline hover:text-[#F5BE3F]"
            >
              Add bio (max 256 characters)
            </button>
          )}

          {/* Followers / Following Counts */}
          <div className="mt-4 flex items-center justify-center gap-8 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => onOpenFollowList(currentProfile, 'followers')}
              className="text-center transition hover:opacity-80"
            >
              <p className="font-mono-tabular text-lg font-extrabold text-white">
                {formatCompactCount(currentProfile.followersCount)}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                Followers
              </p>
            </button>

            <div className="h-7 w-px bg-white/15" />

            <button
              type="button"
              onClick={() => onOpenFollowList(currentProfile, 'following')}
              className="text-center transition hover:opacity-80"
            >
              <p className="font-mono-tabular text-lg font-extrabold text-white">
                {formatCompactCount(currentProfile.followingCount)}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                Following
              </p>
            </button>
          </div>

          {!verified && (
            <p className="mt-3 text-[11px] text-white/55">
              Reach <span className="font-bold text-[#00E5FF]">1,000 Followers</span> to unlock the Blue Electric Verified Badge.
            </p>
          )}

          {/* Music Stats when Artist / Owner */}
          {(currentProfile.isOwner || currentProfile.isArtist || currentProfile.totalPlays > 0) && (
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
              <div>
                <p className="font-mono-tabular text-base font-extrabold text-[#F5BE3F]">
                  {formatCompactCount(currentProfile.monthlyListeners)}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  Monthly Listeners
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-base font-extrabold text-white">
                  {formatCompactCount(currentProfile.totalPlays)}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  Total Plays
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-base font-extrabold text-white">
                  {formatCompactCount(currentProfile.songsCount || songsCount)}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                  Total Songs
                </p>
              </div>
            </div>
          )}

          {/* Edit Profile + Logout */}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#F5BE3F] px-3 py-2 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
            >
              <Edit3 className="h-4 w-4" />
              <span>EDIT PROFILE</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-black px-3 py-2 text-xs font-extrabold tracking-wider text-white hover:border-[#FF2E4D] hover:text-[#FF7A8F]"
            >
              <LogOut className="h-4 w-4" />
              <span>LOGOUT</span>
            </button>
          </div>
        </section>
      ) : (
        <section
          aria-label="Login to AYBULLO"
          className="rounded-2xl border border-[#F5BE3F]/40 bg-[#0D0D0D] p-5 text-center"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#F5BE3F] bg-black shadow-lg">
            <img
              src="/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg"
              alt="AYBULLO"
              className="h-full w-full object-cover object-top"
            />
          </div>
          <h1 className="gold-title-gradient font-display mt-3 flex items-center justify-center gap-1.5 text-2xl font-extrabold tracking-wide">
            <span>AYBULLO FAN ACCOUNT</span>
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-white/70">
            Listen freely anytime. Sign in with Google or Email to follow artists, love songs, comment, and customize your profile.
          </p>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              disabled={!authReady}
              onClick={onGoogleQuickLogin}
              className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold tracking-wider text-black transition hover:bg-white/90 disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>1-CLICK GOOGLE LOGIN</span>
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
            >
              <LogIn className="h-4 w-4" />
              <span>LOGIN / SIGN UP WITH EMAIL</span>
            </button>
          </div>
        </section>
      )}

      {/* Library Quick Stats & Shortcuts */}
      <section aria-label="Library Shortcuts" className="rounded-2xl border border-white/10 bg-[#0D0D0D] p-5">
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <p className="font-mono-tabular text-base font-extrabold text-white">{songsCount}</p>
            <p className="text-[11px] text-white/60">Songs</p>
          </div>
          <div>
            <p className="font-mono-tabular text-base font-extrabold text-[#F5BE3F]">{likedCount}</p>
            <p className="text-[11px] text-white/60">Liked</p>
          </div>
          <div>
            <p className="font-mono-tabular text-base font-extrabold text-white">{offlineCount}</p>
            <p className="text-[11px] text-white/60">Offline</p>
          </div>
          <div>
            <p className="font-mono-tabular text-base font-extrabold text-white">{beatsCount}</p>
            <p className="text-[11px] text-white/60">Beats</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenLikedSongs}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black px-3 py-2 text-xs font-bold text-white hover:border-[#F5BE3F]"
          >
            <Heart className="h-4 w-4 text-[#FF2E4D]" />
            <span>LIKED SONGS</span>
          </button>
          <button
            type="button"
            onClick={onOpenBeats}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black px-3 py-2 text-xs font-bold text-white hover:border-[#F5BE3F]"
          >
            <Music className="h-4 w-4 text-[#F5BE3F]" />
            <span>BEATS ({beatsCount})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenMakhedama}
          className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#F5BE3F]/50 bg-black px-4 py-2 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/10"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>MAKHEDAMA ALBUM COUNTDOWN</span>
        </button>

        {!notificationsEnabled && typeof Notification !== 'undefined' && (
          <button
            type="button"
            onClick={onEnableNotifications}
            className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] px-4 py-2 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
          >
            <Bell className="h-4 w-4" />
            <span>ENABLE NEW RELEASE ALERTS</span>
          </button>
        )}
      </section>

      <BookMeView />
      <div aria-hidden="true" className="h-20" />
    </div>
  );
}
