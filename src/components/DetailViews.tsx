import {
  Bell,
  Camera,
  Check,
  Crown,
  Download,
  Edit3,
  ExternalLink,
  Film,
  Heart,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  Music,
  Pause,
  Play,
  Settings,
  Sparkles,
  UploadCloud,
  User,
  UserPlus,
} from 'lucide-react';
import {type ChangeEvent, useState} from 'react';
import {formatSpacedCount, isProfileVerified} from '../data/socialSeed';
import type {ArtistProfile, SocialProfile, Song, VideoItem} from '../types/music';
import type {LikeAnimationOption, LikeColorOption} from '../types/studioStyle';
import {getFollowRelation} from '../utils/followUtils';
import {
  formatDateReadable,
  type AccountTier,
  type PremiumRecord,
} from '../utils/monetizationStore';
import {AudiomackCropModal, type CropConfirmResult} from './AudiomackCropModal';
import {BookMeView} from './BookMeView';
import {CoverArtwork} from './CoverArtwork';
import {ProfilePictureModal} from './ProfilePictureModal';
import {PWAInstallButton} from './PWAInstallButton';
import {EXACT_COPYRIGHT_TEXT} from './SettingsModal';
import {SongRow} from './SongRow';
import {VerifiedBadge} from './VerifiedBadge';
import {getYouTubeEmbedUrl} from './VideosView';

interface ArtistDetailViewProps {
  artist: ArtistProfile;
  socialProfile?: SocialProfile;
  hdAvatarUrl?: string | null;
  songs: Song[];
  videos: VideoItem[];
  currentSongId: string | null;
  isPlaying: boolean;
  downloadingIds: Set<string>;
  likedSongsIdSet: Set<string>;
  loveCounts: Record<string, number>;
  songPlaysMap: Record<string, number>;
  isFollowing: boolean;
  followsMe?: boolean;
  followBusy: boolean;
  isOwnProfile: boolean;
  protectedLatestSongId?: string;
  likeColor?: LikeColorOption;
  likeAnimation?: LikeAnimationOption;
  nowMs?: number;
  offlineMeta: Map<string, {sizeBytes: number; fileName: string; savedAt: number}>;
  onToggleFollow: () => void;
  onOpenEditProfile: () => void;
  onOpenFollowList: (kind: 'followers' | 'following') => void;
  onPlaySong: (song: Song) => void;
  onToggleLove: (song: Song) => void;
  onDownload: (song: Song) => void;
  onOpenLyrics: (song: Song) => void;
  onOpenComments: (song: Song) => void;
  onOpenBeat?: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onOpenVideo: (video: VideoItem) => void;
  onOpenMakhedama: () => void;
}

export function ArtistDetailView({
  artist,
  socialProfile,
  hdAvatarUrl = null,
  songs,
  videos,
  currentSongId,
  isPlaying,
  downloadingIds,
  likedSongsIdSet,
  loveCounts,
  songPlaysMap,
  isFollowing,
  followsMe = false,
  followBusy,
  isOwnProfile,
  protectedLatestSongId,
  likeColor = 'gold',
  likeAnimation = 'pop',
  nowMs,
  offlineMeta,
  onToggleFollow,
  onOpenEditProfile,
  onOpenFollowList,
  onPlaySong,
  onToggleLove,
  onDownload,
  onOpenLyrics,
  onOpenComments,
  onOpenBeat,
  onDeleteSong,
  onOpenVideo,
  onOpenMakhedama,
}: ArtistDetailViewProps) {
  const displayName = socialProfile?.displayName || artist.name;
  const username = socialProfile?.username || artist.username || artist.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const bio = socialProfile?.bio ?? artist.bio;
  const photoUrl = (isOwnProfile && hdAvatarUrl) || socialProfile?.photoUrl || artist.imageUrl;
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
  const [avatarZoomOpen, setAvatarZoomOpen] = useState(false);
  const followRel = getFollowRelation(
    socialProfile?.uid ?? artist.id,
    isFollowing ? new Set([socialProfile?.uid ?? artist.id]) : new Set(),
    followsMe ? new Set([socialProfile?.uid ?? artist.id]) : new Set(),
  );

  return (
    <section aria-label={`Profile ${displayName}`} className="space-y-5 bg-black">
      <div className="flex flex-col items-center bg-black py-5 text-center">
        <button
          type="button"
          onClick={() => setAvatarZoomOpen(true)}
          aria-label={`View ${displayName} profile picture`}
          className="flex h-[120px] w-[120px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-[#FFC107] bg-black transition active:scale-95"
        >
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <User className="h-12 w-12 text-[#8E8E93]" />
          )}
        </button>

        <h1 className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[28px] font-black leading-tight tracking-tight text-white">
          <span>{displayName}</span>
          {isVerified && <VerifiedBadge size="md" variant="gold" />}
        </h1>
        <div className="mt-1 flex items-center justify-center gap-2">
          <p className="text-[16px] font-semibold text-[#FFC107]">@{username}</p>
          {!isOwnProfile && followRel.showFollowsYouBadge && (
            <span className="rounded-full bg-[#1C1C1E] px-2.5 py-0.5 text-[11px] font-semibold text-[#A1A1AA]">
              Follows You
            </span>
          )}
        </div>

        {bio && (
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[#A1A1AA]">{bio}</p>
        )}

        {/* Followers & Following Counts (Clickable) */}
        <div className="mt-5 flex w-full max-w-xs items-center justify-center">
          <button
            type="button"
            onClick={() => onOpenFollowList('followers')}
            className="flex-1 text-center transition hover:opacity-80"
          >
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(followersCount)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Followers
            </p>
          </button>

          <div className="h-8 w-px bg-[#1E1E1E]" />

          <button
            type="button"
            onClick={() => onOpenFollowList('following')}
            className="flex-1 text-center transition hover:opacity-80"
          >
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(followingCount)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Following
            </p>
          </button>
        </div>

        {/* FOLLOW / EDIT PROFILE button */}
        <div className="mt-5 w-full max-w-xs">
          {isOwnProfile ? (
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[12px] bg-white px-5 py-2.5 text-[13px] font-black uppercase tracking-wider text-black transition hover:bg-white/90 active:scale-[0.99]"
            >
              <Edit3 className="h-4 w-4" />
              <span>EDIT PROFILE</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={followBusy}
              onClick={onToggleFollow}
              className={`flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[12px] px-6 py-2.5 text-[13px] font-black uppercase tracking-wider transition disabled:opacity-60 ${
                followRel.isFollowing
                  ? 'border border-white bg-transparent text-white hover:bg-white/10'
                  : 'bg-white text-black hover:bg-white/90'
              }`}
            >
              {followRel.isMutual ? (
                <span>{followRel.label}</span>
              ) : followRel.isFollowing ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>{followRel.label}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>{followRel.label}</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Music Stats: Monthly Listeners, Total Plays, Total Songs */}
        <div className="mt-5 grid w-full grid-cols-3 border-y border-[#1E1E1E] py-4 text-center">
          <div>
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(monthlyListeners)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Listeners
            </p>
          </div>
          <div className="border-x border-[#1E1E1E]">
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(totalPlays)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Plays
            </p>
          </div>
          <div>
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(totalSongs)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Songs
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

      <ProfilePictureModal
        isOpen={avatarZoomOpen}
        imageUrl={photoUrl}
        displayName={displayName}
        onClose={() => setAvatarZoomOpen(false)}
      />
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

interface BeatDetailViewProps {
  beat: Song;
  isActive: boolean;
  isPlaying: boolean;
  isDownloading: boolean;
  isDownloaded: boolean;
  chatBusy?: boolean;
  onTogglePlayBeat: (beat: Song) => void;
  onDownloadBeat: (beat: Song) => void;
  onWantBeat: (beat: Song) => void;
}

export function BeatDetailView({
  beat,
  isActive,
  isPlaying,
  isDownloading,
  isDownloaded,
  chatBusy = false,
  onTogglePlayBeat,
  onDownloadBeat,
  onWantBeat,
}: BeatDetailViewProps) {
  const beatPrice = beat.beatPrice || 'FREE';
  const producerName = beat.producers || beat.artist || 'AYBULLO';
  const moodLabel = beat.genre || 'Amapiano';
  const playingNow = isActive && isPlaying;

  return (
    <section aria-label={beat.title} className="space-y-5">
      <div className="rounded-3xl border border-[#F5BE3F]/45 bg-[#0D0D0D] p-5 text-center gold-glow">
        <div className="mx-auto max-w-[230px]">
          <CoverArtwork
            coverDataUrl={beat.coverDataUrl}
            alt={beat.title}
            watermarkSize="md"
            className="aspect-square w-full rounded-2xl border-2 border-[#F5BE3F]/70 shadow-[0_0_28px_rgba(245,190,63,0.28)]"
          />
        </div>

        <h1 className="mt-4 text-2xl font-black tracking-tight text-white">{beat.title}</h1>
        <p className="mt-1 text-sm font-semibold text-white/75">
          Prod. by <span className="text-[#F5BE3F]">{producerName}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
          <span className="rounded-full border border-[#FFD700]/45 bg-[#141006] px-3 py-1 text-[#FFD700]">
            {moodLabel}
          </span>
          {beat.bpm ? (
            <span className="rounded-full border border-white/15 bg-black px-3 py-1 text-white/80">
              {beat.bpm} BPM
            </span>
          ) : null}
        </div>

        {/* BIG PROMINENT BEAT PRICE */}
        <div className="mt-5 rounded-2xl border border-[#FFD700]/60 bg-gradient-to-r from-[#1D1605] via-[#121212] to-[#051B26] py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">
            BEAT PRICE
          </p>
          <p
            className="mt-1 text-4xl font-black tracking-wider text-[#FFD700]"
            style={{textShadow: '0 0 18px rgba(255, 215, 0, 0.45)'}}
          >
            {beatPrice}
          </p>
        </div>

        {/* Full Play + SibaTune Download Controls */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onTogglePlayBeat(beat)}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-black tracking-wider text-black gold-btn-glow"
          >
            {playingNow ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                <span>PAUSE BEAT</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>PLAY BEAT</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isDownloading}
            onClick={() => onDownloadBeat(beat)}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold tracking-wider transition ${
              isDownloaded
                ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E]'
                : 'border-[#F5BE3F]/75 bg-black text-[#F5BE3F] hover:bg-[#F5BE3F]/10'
            }`}
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isDownloaded ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>
              {isDownloading ? 'SAVING...' : isDownloaded ? 'DOWNLOADED ✓' : 'DOWNLOAD'}
            </span>
          </button>
        </div>

        {/* I WANT THIS BEAT -> OPENS PRODUCER CHAT */}
        <button
          type="button"
          disabled={chatBusy}
          onClick={() => onWantBeat(beat)}
          className="mt-3 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FFD700] to-[#F5BE3F] px-5 py-3 text-sm font-black tracking-wide text-black shadow-[0_0_24px_rgba(255,215,0,0.45)] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          {chatBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MessageCircle className="h-5 w-5" />
          )}
          <span>I Want This Beat</span>
        </button>
      </div>

      <div aria-hidden="true" className="h-20" />
    </section>
  );
}

interface ProfileViewProps {
  isLoggedIn: boolean;
  authReady: boolean;
  currentProfile: SocialProfile | null;
  bannerUrl?: string;
  hdAvatarUrl?: string | null;
  hdBannerUrl?: string | null;
  profileSongs?: Song[];
  songsCount: number;
  beatsCount: number;
  likedCount: number;
  offlineCount: number;
  notificationsEnabled: boolean;
  accountTier?: AccountTier;
  premiumRecord?: PremiumRecord | null;
  isArtistMode?: boolean;
  onToggleArtistMode?: () => void;
  onOpenPremium?: () => void;
  onPlaySong?: (song: Song) => void;
  onQuickSaveAvatar?: (result: CropConfirmResult) => Promise<void> | void;
  onQuickSaveBanner?: (result: CropConfirmResult) => Promise<void> | void;
  onOpenAuth: () => void;
  onGoogleQuickLogin: () => void;
  onOpenEditProfile: () => void;
  onLogout: () => void;
  onOpenFollowList: (profile: SocialProfile, kind: 'followers' | 'following') => void;
  onEnableNotifications: () => void;
  onOpenLikedSongs: () => void;
  onOpenBeats: () => void;
  onOpenMessages: () => void;
  onOpenMakhedama: () => void;
  onOpenUpload: () => void;
  onOpenDownloads: () => void;
  onOpenSettings: () => void;
}

export function ProfileView({
  isLoggedIn,
  authReady,
  currentProfile,
  bannerUrl,
  hdAvatarUrl = null,
  hdBannerUrl = null,
  profileSongs = [],
  songsCount,
  beatsCount,
  likedCount,
  offlineCount,
  notificationsEnabled,
  accountTier = 'free',
  premiumRecord = null,
  isArtistMode = false,
  onToggleArtistMode,
  onOpenPremium,
  onPlaySong,
  onQuickSaveAvatar,
  onQuickSaveBanner,
  onOpenAuth,
  onGoogleQuickLogin,
  onOpenEditProfile,
  onLogout,
  onOpenFollowList,
  onEnableNotifications,
  onOpenLikedSongs,
  onOpenBeats,
  onOpenMessages,
  onOpenMakhedama,
  onOpenUpload,
  onOpenDownloads,
  onOpenSettings,
}: ProfileViewProps) {
  const verified = currentProfile ? isProfileVerified(currentProfile) : false;
  const isPremium = accountTier === 'premium' && Boolean(premiumRecord);
  const showArtistBadge = Boolean(
    isArtistMode || verified || currentProfile?.isArtist || currentProfile?.isOwner,
  );
  const displayAvatarUrl = hdAvatarUrl || currentProfile?.photoUrl || '';
  const displayBannerUrl = hdBannerUrl || bannerUrl || '';
  const [avatarPreview, setAvatarPreview] = useState<{url?: string; name: string} | null>(null);
  const [cropState, setCropState] = useState<{file: File; shape: 'circle' | 'banner'} | null>(null);
  const recentUploads = [...profileSongs]
    .sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0))
    .slice(0, 10);
  const joinedYear = (() => {
    const raw = currentProfile?.createdAt as {toDate?: () => Date; seconds?: number} | number | undefined;
    if (typeof raw === 'number' && Number.isFinite(raw)) return new Date(raw).getFullYear();
    if (raw && typeof raw === 'object') {
      if (typeof raw.toDate === 'function') return raw.toDate().getFullYear();
      if (typeof raw.seconds === 'number') return new Date(raw.seconds * 1000).getFullYear();
    }
    return 2026;
  })();

  const handleQuickPick = (e: ChangeEvent<HTMLInputElement>, shape: 'circle' | 'banner') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropState({file, shape});
  };

  return (
    <div className="space-y-6 bg-black pb-6">
      {/* Profile Hero — 180px Dark Gold-to-Black Banner + Overlapping 110px Avatar + NO glow */}
      {isLoggedIn && currentProfile ? (
        <section aria-label="My Profile" className="bg-black">
          {/* 180px Banner (tap to pick + crop banner in Audiomack editor) */}
          <label className="relative -mx-4 block h-[180px] cursor-pointer overflow-hidden bg-gradient-to-b from-[#2A2008] via-[#120E04] to-black">
            {displayBannerUrl && (
              <>
                <img
                  src={displayBannerUrl}
                  alt="Profile banner"
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-black/80"
                />
              </>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleQuickPick(e, 'banner')}
              aria-label="Change banner photo"
              className="sr-only"
            />
          </label>

          {/* 110px Overlapping Circle Photo + 32px Gold Camera Button */}
          <div className="relative z-10 mx-auto -mt-[55px] h-[110px] w-[110px]">
            <button
              type="button"
              onClick={() =>
                setAvatarPreview({
                  url: displayAvatarUrl,
                  name: currentProfile.displayName,
                })
              }
              aria-label="View profile picture"
              className="flex h-[110px] w-[110px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-[#FFC107] bg-black transition active:scale-95"
            >
              {displayAvatarUrl ? (
                <img
                  src={displayAvatarUrl}
                  alt={currentProfile.displayName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <User className="h-11 w-11 text-[#8E8E93]" />
              )}
            </button>
            <label
              aria-label="Change profile picture"
              className="absolute right-0 bottom-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#FFC107] text-black transition active:scale-95"
            >
              <Camera className="h-4 w-4" strokeWidth={2.4} />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleQuickPick(e, 'circle')}
                className="sr-only"
              />
            </label>
          </div>

          {/* Name + Flat Badge + Username + VERIFIED ARTIST Pill + Bio */}
          <div className="mt-4 flex flex-col items-center text-center">
            <h1 className="flex items-center justify-center gap-2 text-[28px] font-black leading-tight tracking-tight text-white">
              <span>{currentProfile.displayName}</span>
              {verified && <VerifiedBadge size="md" variant="gold" />}
            </h1>

            <p className="mt-1 text-[16px] font-semibold text-[#FFC107]">
              @{currentProfile.username}
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              {isPremium ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFC107] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.08em] text-black">
                  <Crown className="h-3 w-3" />
                  <span>Premium</span>
                </span>
              ) : (
                <span className="inline-block rounded-full border border-white/20 bg-[#141414] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#A1A1AA]">
                  Free
                </span>
              )}
              {showArtistBadge && (
                <span className="inline-block rounded-full bg-[#FFC107] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.08em] text-black">
                  Artist
                </span>
              )}
            </div>

            {currentProfile.bio ? (
              <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[#A1A1AA]">
                {currentProfile.bio}
              </p>
            ) : (
              <button
                type="button"
                onClick={onOpenEditProfile}
                className="mt-2 text-[14px] font-medium text-[#8E8E93] underline hover:text-white"
              >
                Add bio
              </button>
            )}
          </div>

          {/* Stats — WHITE BOLD 24px (Sora / Outfit), FULL numbers, GREY 11px uppercase, thin #1E1E1E dividers */}
          <div className="mt-6 grid grid-cols-3 border-y border-[#1E1E1E] py-5 text-center">
            <button
              type="button"
              onClick={() => onOpenFollowList(currentProfile, 'followers')}
              className="transition hover:opacity-80"
            >
              <p className="font-numbers text-[24px] font-bold leading-none text-white">
                {formatSpacedCount(currentProfile.followersCount)}
              </p>
              <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93]">
                Followers
              </p>
            </button>

            <button
              type="button"
              onClick={() => onOpenFollowList(currentProfile, 'following')}
              className="border-x border-[#1E1E1E] transition hover:opacity-80"
            >
              <p className="font-numbers text-[24px] font-bold leading-none text-white">
                {formatSpacedCount(currentProfile.followingCount)}
              </p>
              <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93]">
                Following
              </p>
            </button>

            <div>
              <p className="font-numbers text-[24px] font-bold leading-none text-white">
                {formatSpacedCount(currentProfile.totalPlays || currentProfile.songsCount || songsCount)}
              </p>
              <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8E93]">
                {currentProfile.totalPlays > 0 ? 'Plays' : 'Songs'}
              </p>
            </div>
          </div>

          {/* Buttons: EDIT PROFILE (White bg, black text) + LOGOUT (White 1px border, transparent) */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] bg-white px-4 py-2.5 text-[13px] font-black uppercase tracking-wider text-black transition hover:bg-white/90 active:scale-[0.99]"
            >
              <Edit3 className="h-4 w-4" />
              <span>EDIT PROFILE</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] border border-white bg-transparent px-4 py-2.5 text-[13px] font-black uppercase tracking-wider text-white transition hover:bg-white/10 active:scale-[0.99]"
            >
              <LogOut className="h-4 w-4" />
              <span>LOGOUT</span>
            </button>
          </div>

          {/* Premium Status Card */}
          {onOpenPremium && (
            <button
              type="button"
              onClick={onOpenPremium}
              className={`mt-4 flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition active:scale-[0.99] ${
                isPremium
                  ? 'border-[#FFC107]/50 bg-[#1A1405]'
                  : 'border-[#FFC107]/40 bg-[#0D0D0D]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFC107] text-black">
                  <Crown className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-extrabold text-white">
                    {isPremium ? 'Premium Active' : 'Go Premium — R29/month'}
                  </p>
                  <p className="truncate text-[12px] text-[#A1A1AA]">
                    {isPremium && premiumRecord
                      ? `Active until ${formatDateReadable(premiumRecord.untilMs)} · No ads`
                      : 'No ads, offline mode, gold crown badge'}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#FFC107] px-3 py-1 text-[11px] font-black text-black">
                {isPremium ? 'Manage' : 'Upgrade'}
              </span>
            </button>
          )}

          {/* Artist Mode Toggle */}
          {onToggleArtistMode && (
            <button
              type="button"
              onClick={onToggleArtistMode}
              className="mt-3 flex w-full items-center justify-between gap-3 rounded-[16px] border border-[#1E1E1E] bg-[#0D0D0D] px-4 py-3.5 text-left transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[#FFC107]" />
                <div>
                  <p className="text-[14px] font-bold text-white">Artist Mode</p>
                  <p className="text-[12px] text-[#8E8E93]">
                    Upload music, schedule drops &amp; boost songs
                  </p>
                </div>
              </div>
              <span
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  isArtistMode ? 'bg-[#FFC107]' : 'bg-[#2C2C2E]'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    isArtistMode ? 'translate-x-5 bg-black' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>
          )}

          {/* RECENT UPLOADS Horizontal Scroll */}
          {recentUploads.length > 0 && (
            <div className="mt-7 space-y-3">
              <h2 className="text-[16px] font-black uppercase tracking-[0.06em] text-white">
                RECENT UPLOADS
              </h2>
              <div className="flex gap-3.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {recentUploads.map((song) => (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => onPlaySong?.(song)}
                    className="w-[132px] shrink-0 text-left transition active:scale-[0.98]"
                  >
                    <CoverArtwork
                      coverDataUrl={song.coverDataUrl}
                      alt={song.title}
                      className="h-[132px] w-[132px] rounded-[12px]"
                    />
                    <p className="mt-2 truncate text-[14px] font-bold text-white">{song.title}</p>
                    <p className="truncate text-[12px] text-[#8E8E93]">{song.artist}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ABOUT Card — dark #121212 rounded 16px (bio + South Africa + Joined 2026) */}
          <div className="mt-7 rounded-[16px] bg-[#121212] p-5 space-y-3">
            <h2 className="text-[13px] font-black uppercase tracking-[0.08em] text-[#8E8E93]">
              ABOUT
            </h2>
            <p className="text-[15px] leading-relaxed text-[#E4E4E7]">
              {currentProfile.bio ||
                'Independent artist sharing original music on SibaTune.'}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#1E1E1E] pt-3 text-[13px] font-medium text-[#A1A1AA]">
              <span>South Africa</span>
              <span>Joined {joinedYear}</span>
            </div>
          </div>
        </section>
      ) : (
        <section aria-label="Login to SibaTune" className="bg-black">
          <div className="relative -mx-4 h-[180px] overflow-hidden bg-gradient-to-b from-[#2A2008] via-[#120E04] to-black" />
          <div className="relative z-10 mx-auto -mt-[55px] h-[110px] w-[110px]">
            <button
              type="button"
              onClick={() =>
                setAvatarPreview({
                  url: '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg',
                  name: 'SibaTune',
                })
              }
              aria-label="View profile picture"
              className="flex h-[110px] w-[110px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-[#FFC107] bg-black transition active:scale-95"
            >
              <img
                src="/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg"
                alt="SibaTune"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
            </button>
          </div>
          <div className="mt-4 text-center">
            <h1 className="text-[28px] font-black leading-tight tracking-tight text-white">
              SibaTune Account
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-[#A1A1AA]">
              Sign in with Google or Email to follow artists, love songs, comment, and customize your profile.
            </p>
          </div>

          <div className="mt-5 space-y-3">
            <button
              type="button"
              disabled={!authReady}
              onClick={onGoogleQuickLogin}
              className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[12px] bg-white px-4 py-2.5 text-[13px] font-black uppercase tracking-wider text-black transition hover:bg-white/90 disabled:opacity-50"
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
              <span>CONTINUE WITH GOOGLE</span>
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] border border-white bg-transparent px-4 py-2.5 text-[13px] font-black uppercase tracking-wider text-white transition hover:bg-white/10"
            >
              <LogIn className="h-4 w-4" />
              <span>LOGIN / SIGN UP WITH EMAIL</span>
            </button>

            {onOpenPremium && (
              <button
                type="button"
                onClick={onOpenPremium}
                className="flex w-full items-center justify-between gap-3 rounded-[16px] border border-[#FFC107]/40 bg-[#0D0D0D] p-4 text-left transition active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFC107] text-black">
                    <Crown className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-extrabold text-white">
                      Go Premium — R29/month
                    </p>
                    <p className="truncate text-[12px] text-[#A1A1AA]">
                      Remove all ads &amp; unlock offline music
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#FFC107] px-3 py-1 text-[11px] font-black text-black">
                  Go
                </span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Library Quick Stats & Actions — PURE BLACK, thin #1E1E1E dividers, NO card box */}
      <section aria-label="Library Shortcuts" className="space-y-5 bg-black pt-1">
        <div className="grid grid-cols-4 border-y border-[#1E1E1E] py-4 text-center">
          <div>
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(songsCount)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Songs
            </p>
          </div>
          <div className="border-l border-[#1E1E1E]">
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(likedCount)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Liked
            </p>
          </div>
          <div className="border-l border-[#1E1E1E]">
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(offlineCount)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Offline
            </p>
          </div>
          <div className="border-l border-[#1E1E1E]">
            <p className="font-numbers text-[22px] font-bold leading-tight text-white">
              {formatSpacedCount(beatsCount)}
            </p>
            <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#8E8E93]">
              Beats
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenUpload}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[#1A1A1A] px-3 py-2 text-[13px] font-bold text-white transition hover:bg-[#262626]"
          >
            <UploadCloud className="h-4 w-4 text-white" />
            <span>Upload Music</span>
          </button>
          <button
            type="button"
            onClick={onOpenDownloads}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[#1A1A1A] px-3 py-2 text-[13px] font-bold text-white transition hover:bg-[#262626]"
          >
            <Download className="h-4 w-4 text-white" />
            <span>Downloads ({offlineCount})</span>
          </button>
          <button
            type="button"
            onClick={onOpenLikedSongs}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[#1A1A1A] px-3 py-2 text-[13px] font-bold text-white transition hover:bg-[#262626]"
          >
            <Heart className="h-4 w-4 text-white" />
            <span>Liked Songs</span>
          </button>
          <button
            type="button"
            onClick={onOpenBeats}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[#1A1A1A] px-3 py-2 text-[13px] font-bold text-white transition hover:bg-[#262626]"
          >
            <Music className="h-4 w-4 text-white" />
            <span>Beats ({beatsCount})</span>
          </button>
          <button
            type="button"
            onClick={onOpenMessages}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[#1A1A1A] px-3 py-2 text-[13px] font-bold text-white transition hover:bg-[#262626]"
          >
            <MessageCircle className="h-4 w-4 text-white" />
            <span>Beat Messages</span>
          </button>
          <button
            type="button"
            onClick={onOpenMakhedama}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[#1A1A1A] px-3 py-2 text-[13px] font-bold text-white transition hover:bg-[#262626]"
          >
            <Lock className="h-4 w-4 text-white" />
            <span>MAKHEDAMA</span>
          </button>
        </div>

        <PWAInstallButton variant="button" />

        {!notificationsEnabled && typeof Notification !== 'undefined' && (
          <button
            type="button"
            onClick={onEnableNotifications}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[12px] border border-[#2A2A2A] bg-transparent px-4 py-2 text-[13px] font-bold text-white transition hover:bg-[#1A1A1A]"
          >
            <Bell className="h-4 w-4" />
            <span>Enable Release Alerts</span>
          </button>
        )}
      </section>

      <BookMeView />

      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={onOpenSettings}
          className="text-[11px] font-semibold tracking-wide text-[#8E8E93] transition hover:text-white"
        >
          {EXACT_COPYRIGHT_TEXT}
        </button>
      </div>

      <div aria-hidden="true" className="h-20" />

      <ProfilePictureModal
        isOpen={Boolean(avatarPreview)}
        imageUrl={avatarPreview?.url}
        displayName={avatarPreview?.name || 'Profile'}
        onClose={() => setAvatarPreview(null)}
      />

      <AudiomackCropModal
        isOpen={Boolean(cropState)}
        file={cropState?.file ?? null}
        shape={cropState?.shape ?? 'circle'}
        onCancel={() => setCropState(null)}
        onConfirm={(result: CropConfirmResult) => {
          const shape = cropState?.shape;
          setCropState(null);
          if (shape === 'banner') {
            void onQuickSaveBanner?.(result);
          } else if (shape === 'circle') {
            void onQuickSaveAvatar?.(result);
          }
        }}
      />
    </div>
  );
}
