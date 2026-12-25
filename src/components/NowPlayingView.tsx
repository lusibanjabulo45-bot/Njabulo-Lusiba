import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Flag,
  Heart,
  ListMusic,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  User,
  Volume1,
  Volume2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {formatSpacedCount} from '../data/socialSeed';
import type {RepeatMode, SocialProfile, Song, SongStats} from '../types/music';
import {DEFAULT_STUDIO_STYLE, type StudioStyleConfig} from '../types/studioStyle';
import {resolveKaraokeCues} from '../utils/audioFingerprint';
import {getFollowRelation} from '../utils/followUtils';
import {
  analyzeSongWaveform,
  getCachedWaveform,
  WAVEFORM_BAR_COUNT,
} from '../utils/waveformAnalyzer';
import {extractReleaseYear, formatReleaseDateWords} from '../utils/releaseUtils';
import {CoverArtwork, isDefaultFeatherCover, upgradeToHdCover} from './CoverArtwork';
import {PinchZoomCover} from './PinchZoomCover';

interface NowPlayingViewProps {
  isOpen: boolean;
  song: Song | null;
  fallbackTitle?: string;
  fallbackArtist?: string;
  coverDataUrl?: string;
  songStats?: SongStats;
  uploaderProfile?: SocialProfile | null;
  isFollowingUploader?: boolean;
  uploaderFollowsMe?: boolean;
  followBusy?: boolean;
  moreFromArtistSongs: Song[];
  queueSongs: Song[];
  isPlaying: boolean;
  isLoadingAudio?: boolean;
  isDownloading: boolean;
  isDownloaded: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeatMode: RepeatMode;
  isLoved: boolean;
  loveCount: number;
  isModActive?: boolean;
  studioStyle?: StudioStyleConfig;
  onClose: () => void;
  onTogglePlay: () => void;
  onToggleLove: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeatMode?: () => void;
  onOpenPlaylistPicker: (song: Song) => void;
  onOpenSibaMod?: () => void;
  onDownloadSong: (song: Song) => void;
  onShareSong: (song: Song) => void;
  onOpenLyrics: () => void;
  onViewUploaderProfile: () => void;
  onToggleFollowUploader: () => void;
  onSearchGenre: (genre: string) => void;
  onOpenAlbum: (albumName: string) => void;
  onReupSong: (song: Song) => void;
  onReportSong: (song: Song, reason: string) => Promise<void>;
  onSelectTrackFromList: (song: Song) => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const FLAT_FALLBACK_WAVEFORM: number[] = Array.from({length: WAVEFORM_BAR_COUNT}, () => 18);

function resolveProductionName(
  song: Song | null,
  songStats: SongStats | undefined,
  fallbackName: string,
): string {
  const label = song?.recordLabel?.trim() || songStats?.recordLabel?.trim();
  if (label) return label;

  const rawPub = (song?.publisher || songStats?.publisher || '').trim();
  const strippedPub = rawPub.replace(/^[©℗\s/]+/, '').trim();
  if (
    strippedPub &&
    strippedPub.toLowerCase() !== 'sibatune' &&
    strippedPub.toLowerCase() !== 'aybullo'
  ) {
    return strippedPub;
  }

  return fallbackName;
}

export function NowPlayingView({
  isOpen,
  song,
  fallbackTitle,
  fallbackArtist,
  coverDataUrl,
  songStats,
  uploaderProfile,
  isFollowingUploader = false,
  uploaderFollowsMe = false,
  followBusy = false,
  moreFromArtistSongs,
  queueSongs,
  isPlaying,
  isLoadingAudio = false,
  isDownloading,
  isDownloaded,
  currentTime,
  duration,
  volume,
  repeatMode,
  isLoved,
  loveCount,
  isModActive = false,
  studioStyle = DEFAULT_STUDIO_STYLE,
  onClose,
  onTogglePlay,
  onToggleLove,
  onPrevious,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleShuffle,
  onCycleRepeatMode,
  onOpenPlaylistPicker,
  onOpenSibaMod,
  onDownloadSong,
  onShareSong,
  onOpenLyrics,
  onViewUploaderProfile,
  onToggleFollowUploader,
  onSearchGenre,
  onOpenAlbum,
  onReupSong,
  onReportSong,
  onSelectTrackFromList,
}: NowPlayingViewProps) {
  const [queueOpen, setQueueOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [zoomedMode, setZoomedMode] = useState(false);
  const [zoomedQueueOpen, setZoomedQueueOpen] = useState(false);
  const [fullscreenZoomScale, setFullscreenZoomScale] = useState(1);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reuppedIds, setReuppedIds] = useState<Set<string>>(new Set());
  const [heartPop, setHeartPop] = useState(false);
  const [coverHeartBurst, setCoverHeartBurst] = useState(false);
  const [dlPercent, setDlPercent] = useState(0);
  const waveformRef = useRef<HTMLDivElement | null>(null);
  const zoomedWaveformRef = useRef<HTMLDivElement | null>(null);
  const detailsRef = useRef<HTMLElement | null>(null);
  const zoomedHistoryPushedRef = useRef(false);

  const openZoomedMode = () => {
    setZoomedQueueOpen(false);
    setFullscreenZoomScale(1);
    setZoomedMode(true);
    try {
      window.history.pushState({sibatuneZoomed: true}, '');
      zoomedHistoryPushedRef.current = true;
    } catch {
      zoomedHistoryPushedRef.current = false;
    }
  };

  const closeZoomedMode = () => {
    setZoomedQueueOpen(false);
    setFullscreenZoomScale(1);
    setZoomedMode(false);
    if (zoomedHistoryPushedRef.current) {
      zoomedHistoryPushedRef.current = false;
      try {
        window.history.back();
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    if (!zoomedMode) return;
    const onPopState = () => {
      zoomedHistoryPushedRef.current = false;
      setZoomedQueueOpen(false);
      setFullscreenZoomScale(1);
      setZoomedMode(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeZoomedMode();
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [zoomedMode]);

  useEffect(() => {
    if (!isOpen && zoomedMode) {
      setZoomedMode(false);
      setZoomedQueueOpen(false);
      zoomedHistoryPushedRef.current = false;
    }
  }, [isOpen, zoomedMode]);

  useEffect(() => {
    if (!isDownloading) {
      setDlPercent(0);
      return;
    }
    setDlPercent(12);
    const id = window.setInterval(() => {
      setDlPercent((prev) => {
        if (prev >= 94) return 94;
        const step = prev < 50 ? 11 : prev < 80 ? 7 : 3;
        return Math.min(94, prev + step);
      });
    }, 240);
    return () => window.clearInterval(id);
  }, [isDownloading]);

  const activeDuration =
    Number.isFinite(duration) && duration > 0 ? duration : song?.durationSec || 0;
  const clampedCurrent = activeDuration > 0 ? Math.min(currentTime, activeDuration) : currentTime;
  const progressRatio =
    activeDuration > 0 ? Math.max(0, Math.min(1, clampedCurrent / activeDuration)) : 0;

  const [waveformBars, setWaveformBars] = useState<number[]>(
    () => getCachedWaveform(song) ?? FLAT_FALLBACK_WAVEFORM,
  );

  useEffect(() => {
    if (!song) {
      setWaveformBars(FLAT_FALLBACK_WAVEFORM);
      return;
    }
    const cached = getCachedWaveform(song);
    if (cached) {
      setWaveformBars(cached);
      return;
    }
    setWaveformBars(FLAT_FALLBACK_WAVEFORM);
    let cancelled = false;
    void analyzeSongWaveform(song, WAVEFORM_BAR_COUNT).then((peaks) => {
      if (!cancelled && peaks && peaks.length > 0) {
        setWaveformBars(peaks);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [song?.id, song?.link]);

  const cues = useMemo(() => resolveKaraokeCues(song, activeDuration), [activeDuration, song]);

  const activeLineIndex = useMemo(() => {
    if (cues.length === 0) return -1;
    let idx = cues.findIndex((c) => clampedCurrent >= c.timeSec && clampedCurrent < c.endSec);
    if (idx === -1) {
      for (let i = cues.length - 1; i >= 0; i--) {
        if (clampedCurrent >= cues[i].timeSec) {
          idx = i;
          break;
        }
      }
    }
    return idx;
  }, [clampedCurrent, cues]);

  if (!isOpen) return null;

  const displayTitle = song?.title?.trim() || fallbackTitle?.trim() || 'Untitled Track';
  const displayArtist = song?.artist?.trim() || fallbackArtist?.trim() || 'Unknown Artist';
  const featuredArtists = song?.featuredArtists?.trim() || '';
  const artistDisplay = featuredArtists ? `${displayArtist} feat. ${featuredArtists}` : displayArtist;

  const genreLabel = song?.genre?.trim() || songStats?.genre?.trim() || 'Music';
  const albumLabel = song?.album?.trim() || songStats?.album?.trim() || 'Single';
  const producerDisplay =
    song?.producers?.trim() || songStats?.producers?.trim() || displayArtist;
  const locationDisplay =
    song?.locationTag?.trim() ||
    songStats?.locationTag?.trim() ||
    'South Africa->Gauteng->Johannesburg';

  const releaseDateWords = formatReleaseDateWords(song ?? {});
  const releaseYear = extractReleaseYear(song ?? {});

  const uploaderName = uploaderProfile?.displayName?.trim() || displayArtist;
  const uploaderFollowers = uploaderProfile?.followersCount ?? 0;
  const productionName = resolveProductionName(song, songStats, uploaderName);

  const totalPlaysLive = Math.max(songStats?.plays ?? 0, 0);
  const totalLikesLive = Math.max(loveCount, songStats?.likesCount ?? 0, isLoved ? 1 : 0);
  const totalReupsLive = songStats?.reupsCount ?? 0;
  const totalPlaylistAddsLive = songStats?.playlistAddsCount ?? 0;
  const volumePercent = Math.round(Math.max(0, Math.min(1, volume)) * 100);

  const followRel = getFollowRelation(
    uploaderProfile?.uid || 'target',
    isFollowingUploader ? new Set([uploaderProfile?.uid || 'target']) : new Set(),
    uploaderFollowsMe ? new Set([uploaderProfile?.uid || 'target']) : new Set(),
  );

  const isShuffleActive = repeatMode === 'shuffle';
  const isRepeatActive = repeatMode === 'repeat-all' || repeatMode === 'repeat-one';
  const seekFromClientX = (clientX: number, targetRef: typeof waveformRef = waveformRef) => {
    const el = targetRef.current;
    if (!el || !song || activeDuration <= 0) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(Number((pct * activeDuration).toFixed(2)));
  };

  const hasCustomCover = !isDefaultFeatherCover(coverDataUrl);
  const blurredBgSrc = hasCustomCover ? upgradeToHdCover(coverDataUrl, false) : '';

  const handleHeartClick = () => {
    setHeartPop(true);
    window.setTimeout(() => setHeartPop(false), 540);
    onToggleLove();
  };

  const handleCoverDoubleTapLike = () => {
    setCoverHeartBurst(true);
    window.setTimeout(() => setCoverHeartBurst(false), 650);
    handleHeartClick();
  };

  void studioStyle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Now Playing"
      className="animate-nowplaying-slide-up fixed inset-0 z-40 overflow-y-auto bg-black text-white"
    >
      <div className="relative mx-auto w-full max-w-xl px-4 sm:px-5">
        {/* FIRST VIEWPORT — Exact Audiomack Layout: ALL IN ONE SCREEN, NO SCROLL */}
        <section
          aria-label="Player Hero"
          className="flex min-h-[100dvh] flex-col justify-between pb-4 pt-2.5"
        >
          {/* 1. TOP ROW: [Down arrow] [FROM THE ALBUM / Album Name] [Queue] — NO app header */}
          <header className="flex h-11 shrink-0 items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Minimize Now Playing"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-95"
            >
              <ChevronDown className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (albumLabel.toLowerCase() !== 'single') {
                  onClose();
                  onOpenAlbum(albumLabel);
                }
              }}
              className="min-w-0 flex-1 text-center"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8E8E93]">
                {albumLabel.toLowerCase() === 'single' ? 'NOW PLAYING' : 'FROM THE ALBUM'}
              </p>
              <p className="truncate text-[13px] font-bold leading-tight text-white">
                {albumLabel}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setQueueOpen((prev) => !prev)}
              aria-label="Open Playback Queue"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
                queueOpen
                  ? 'bg-[#FFD700]/15 text-[#FFD700]'
                  : 'text-white hover:bg-white/10 hover:text-[#FFD700]'
              }`}
            >
              <ListMusic className="h-5 w-5" />
            </button>
          </header>

          {/* Inline Queue Overlay when toggled */}
          {queueOpen && (
            <div className="my-2 rounded-2xl border border-[#FFD700]/35 bg-[#0A0A0A] p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFD700]">
                  Up Next ({queueSongs.length})
                </p>
                <button
                  type="button"
                  onClick={() => setQueueOpen(false)}
                  className="text-xs font-semibold text-white/60 hover:text-white"
                >
                  Close
                </button>
              </div>
              <div className="max-h-44 divide-y divide-white/[0.06] overflow-y-auto">
                {queueSongs.map((qSong) => {
                  const active = song?.id === qSong.id;
                  return (
                    <button
                      key={qSong.id}
                      type="button"
                      onClick={() => {
                        onSelectTrackFromList(qSong);
                        setQueueOpen(false);
                      }}
                      className="flex w-full items-center gap-3 py-2 text-left hover:bg-white/[0.04]"
                    >
                      <CoverArtwork
                        coverDataUrl={qSong.coverDataUrl}
                        alt={qSong.title}
                        className="h-9 w-9 shrink-0 rounded-md"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-xs font-bold ${
                            active ? 'text-[#FFD700]' : 'text-white'
                          }`}
                        >
                          {qSong.title}
                        </p>
                        <p className="truncate text-[11px] text-white/55">{qSong.artist}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. BIG SQUARE COVER: 1 Tap = Fullscreen Zoomed Mode | Pinch = ZOOM up to 3X | Double-tap = LIKE */}
          <div className="my-2 flex flex-1 items-center justify-center">
            <div className="relative mx-auto aspect-square w-full max-w-[min(90vw,360px)] max-h-[44dvh]">
              <PinchZoomCover
                coverDataUrl={coverDataUrl}
                alt={displayTitle}
                maxScale={3}
                fillMode="square"
                onSingleTap={openZoomedMode}
                onDoubleTapLike={handleCoverDoubleTapLike}
                className="h-full w-full rounded-xl"
              />
              {coverHeartBurst && (
                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                  <Heart className="animate-love-pop h-20 w-20 fill-[#FFD700] text-[#FFD700]" />
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM PLAYER STACK */}
          <div className="shrink-0 space-y-3.5">
            {/* 3. EXACT ORDER: [Song Title BIG white bold] -> [Artist grey, NO tick] -> [Feat. grey + Featured Artist GOLD] */}
            <div className="space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <h1 className="line-clamp-1 text-[25px] font-extrabold leading-tight tracking-tight text-white sm:text-[27px]">
                  {displayTitle}
                </h1>
                {isLoadingAudio && (
                  <span className="shrink-0 text-[11px] font-bold text-[#FFD700]">
                    Buffering...
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onViewUploaderProfile}
                className="block max-w-full truncate text-left text-[15px] font-semibold text-[#9CA3AF] transition hover:text-white"
              >
                {displayArtist}
              </button>

              {featuredArtists && (
                <p className="truncate text-[13px] font-semibold">
                  <span className="text-[#9CA3AF]">Feat. </span>
                  <span className="font-bold text-[#FFD700]">{featuredArtists}</span>
                </p>
              )}
            </div>

            {/* 4. ACTION ROW: [Like] [Playlist] [Mod] [Download] [Share] */}
            <div className="grid grid-cols-5 items-center pt-0.5">
              <button
                type="button"
                onClick={handleHeartClick}
                aria-label={isLoved ? 'Unlike song' : 'Like song'}
                aria-pressed={isLoved}
                className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition active:scale-90 ${
                  isLoved ? 'text-[#FFD700]' : 'text-white/85 hover:text-[#FFD700]'
                }`}
              >
                <Heart
                  className={`h-5 w-5 transition-transform ${
                    isLoved ? 'fill-[#FFD700] text-[#FFD700]' : ''
                  } ${heartPop ? 'animate-love-pop' : ''}`}
                />
                <span>Like</span>
              </button>

              <button
                type="button"
                disabled={!song}
                onClick={() => song && onOpenPlaylistPicker(song)}
                aria-label="Add to playlist"
                className="flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold text-white/85 transition hover:text-[#FFD700] active:scale-90 disabled:opacity-40"
              >
                <Plus className="h-5 w-5" />
                <span>Playlist</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenSibaMod?.()}
                aria-label="Open SIBAMOD"
                className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition active:scale-90 ${
                  isModActive
                    ? 'text-[#FFD700] drop-shadow-[0_0_8px_rgba(255,215,0,0.55)]'
                    : 'text-white/85 hover:text-[#FFD700]'
                }`}
              >
                <SlidersHorizontal className="h-5 w-5" />
                <span>Mod</span>
              </button>

              <button
                type="button"
                disabled={!song || isDownloading}
                onClick={() => song && onDownloadSong(song)}
                aria-label={
                  isDownloading
                    ? `Downloading ${dlPercent}%`
                    : isDownloaded
                      ? 'Downloaded offline'
                      : 'Download song'
                }
                className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold transition active:scale-90 disabled:opacity-90 ${
                  isDownloading || isDownloaded
                    ? 'text-[#FFD700]'
                    : 'text-white/85 hover:text-[#FFD700]'
                }`}
              >
                {isDownloading ? (
                  <span className="flex h-5 items-center font-mono-tabular text-[12px] font-black text-[#FFD700]">
                    {dlPercent}%
                  </span>
                ) : isDownloaded ? (
                  <Check className="h-5 w-5 stroke-[2.5]" />
                ) : (
                  <Download className="h-5 w-5" />
                )}
                <span>{isDownloaded ? 'Saved' : isDownloading ? 'Saving' : 'Download'}</span>
              </button>

              <button
                type="button"
                disabled={!song}
                onClick={() => song && onShareSong(song)}
                aria-label="Share song"
                className="flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-semibold text-white/85 transition hover:text-[#FFD700] active:scale-90 disabled:opacity-40"
              >
                <Share2 className="h-5 w-5" />
                <span>Share</span>
              </button>
            </div>

            {/* 5. WAVEFORM: Real audio peaks, static thin vertical bars, orange played / dark grey unplayed */}
            <div>
              <div
                ref={waveformRef}
                role="slider"
                tabIndex={0}
                aria-label="Waveform Scrub Bar"
                aria-valuemin={0}
                aria-valuemax={Math.round(activeDuration)}
                aria-valuenow={Math.round(clampedCurrent)}
                onClick={(e) => seekFromClientX(e.clientX)}
                onPointerDown={(e) => seekFromClientX(e.clientX)}
                onPointerMove={(e) => {
                  if (e.buttons === 1) seekFromClientX(e.clientX);
                }}
                onTouchMove={(e) => {
                  if (e.touches[0]) seekFromClientX(e.touches[0].clientX);
                }}
                onKeyDown={(e) => {
                  if (!song || activeDuration <= 0) return;
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    onSeek(Math.min(activeDuration, clampedCurrent + 5));
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    onSeek(Math.max(0, clampedCurrent - 5));
                  }
                }}
                className="flex h-[52px] cursor-pointer items-end gap-[2px] select-none sm:h-[56px]"
              >
                {waveformBars.map((heightPct, i) => {
                  const barPct = (i + 0.5) / waveformBars.length;
                  const filled = progressRatio > 0 && barPct <= progressRatio;
                  return (
                    <span
                      key={i}
                      style={{height: `${heightPct}%`}}
                      className={`min-w-[1px] flex-1 rounded-t-[1px] ${
                        filled ? 'bg-[#FF7A00]' : 'bg-[#3A3A3A]'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="mt-2 flex items-center justify-between font-mono-tabular text-[13px] font-bold text-white">
                <span>{formatTime(clampedCurrent)}</span>
                <span>{formatTime(activeDuration)}</span>
              </div>
            </div>

            {/* 6. CONTROLS ROW: [...] [Prev] [BIG WHITE Play / Pause] [Next] [Shuffle] */}
            <div className="flex items-center justify-between px-1 pt-0.5 sm:px-4">
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-label="More options"
                className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95 ${
                  moreOpen ? 'text-[#FFD700]' : 'text-[#8E8E93] hover:text-white'
                }`}
              >
                <MoreHorizontal className="h-6 w-6" />
              </button>

              <button
                type="button"
                onClick={onPrevious}
                aria-label="Previous track"
                className="flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-95"
              >
                <SkipBack className="h-7 w-7 fill-current" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-[1.03] active:scale-95 sm:h-[72px] sm:w-[72px]"
              >
                {isPlaying ? (
                  <Pause className="h-8 w-8 fill-current" />
                ) : (
                  <Play className="ml-1 h-8 w-8 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next track"
                className="flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-95"
              >
                <SkipForward className="h-7 w-7 fill-current" />
              </button>

              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Toggle Shuffle"
                title={`Shuffle: ${isShuffleActive ? 'On' : 'Off'}`}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95 ${
                  isShuffleActive
                    ? 'text-[#FFD700] drop-shadow-[0_0_8px_rgba(255,215,0,0.75)]'
                    : 'text-[#8E8E93] hover:text-white'
                }`}
              >
                <Shuffle className="h-5 w-5" />
              </button>
            </div>
          </div>
        </section>

        {/* BELOW THE FOLD: Volume + Lyrics Preview */}
        <section className="mt-4 space-y-6 pb-12">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-[0.14em]">
              <button
                type="button"
                onClick={onOpenLyrics}
                disabled={!song}
                className="text-[#FFD700] hover:brightness-110"
              >
                LYRICS
              </button>
              <span className="text-white/40">TAP TO EXPAND</span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onVolumeChange(volume > 0 ? 0 : 0.6)}
                aria-label="Lower volume"
                className="text-white/55 hover:text-white"
              >
                <Volume1 className="h-4 w-4" />
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #FFD700 ${volumePercent}%, #262626 ${volumePercent}%)`,
                }}
                className="gold-range h-1.5 w-full rounded-full"
              />
              <button
                type="button"
                onClick={() => onVolumeChange(1)}
                aria-label="Max volume"
                className="text-white/75 hover:text-white"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenLyrics}
              disabled={!song}
              className="mt-3.5 w-full space-y-1.5 rounded-xl bg-black/65 px-3 py-2.5 text-center transition hover:bg-black/80"
            >
              {cues.length > 0 ? (
                [-1, 0, 1].map((offset) => {
                  const targetIdx = (activeLineIndex >= 0 ? activeLineIndex : 0) + offset;
                  const line = cues[targetIdx];
                  if (!line) return null;
                  const isActive = offset === 0;
                  return (
                    <p
                      key={`${targetIdx}-${line.timeSec}`}
                      className={`truncate transition-all ${
                        isActive ? 'text-[15px] font-extrabold text-white' : 'text-xs text-white/40'
                      }`}
                    >
                      {line.text}
                    </p>
                  );
                })
              ) : (
                <p className="text-xs font-medium text-white/50">
                  No lyrics yet - Lyrics will be added by artist
                </p>
              )}
            </button>
          </div>

          {/* SONG DETAILS — EXACT ORDERED SPECIFICATION (2 -> 13) ON PURE BLACK */}
          <section
            ref={detailsRef}
            aria-label="Song Details"
            className="space-y-6 border-t border-white/10 pt-7"
          >
            {/* 2. Uploaded By on left, VIEW PROFILE on right */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white/75">Uploaded By</span>
              <button
                type="button"
                onClick={onViewUploaderProfile}
                className="text-xs font-extrabold uppercase tracking-wider text-[#F5BE3F] transition hover:text-[#FFD700]"
              >
                VIEW PROFILE
              </button>
            </div>

            {/* 3. Artist row */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onViewUploaderProfile}
                className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
              >
                <div className="flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F5BE3F]/65 bg-neutral-950">
                  {uploaderProfile?.photoUrl ? (
                    <img
                      src={uploaderProfile.photoUrl}
                      alt={uploaderName}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <User className="h-6 w-6 text-[#F5BE3F]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-[16px] font-extrabold text-white">
                    <span className="truncate">{uploaderName}</span>
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#F5BE3F]">
                    {formatSpacedCount(uploaderFollowers)} Followers
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={followBusy}
                onClick={onToggleFollowUploader}
                className={`min-h-[38px] shrink-0 rounded-full border-2 border-[#FFD700] px-5 py-1.5 text-xs font-black uppercase tracking-wider transition disabled:opacity-50 ${
                  followRel.isFollowing
                    ? 'bg-black text-[#FFD700] hover:bg-[#FFD700]/15'
                    : 'bg-[#FFD700] text-black hover:brightness-105'
                }`}
              >
                {followRel.label}
              </button>
            </div>

            {/* 4. Hashtags */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSearchGenre(genreLabel);
                }}
                className="rounded-lg border border-white/10 bg-[#1C1C1E] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-white transition hover:border-[#F5BE3F]/50 hover:text-[#FFD700]"
              >
                #{genreLabel.toUpperCase()}
              </button>

              <span className="max-w-full truncate rounded-lg border border-white/10 bg-[#1C1C1E] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-white">
                #{locationDisplay.toUpperCase()}
              </span>
            </div>

            {/* 5 -> 9. Metadata Lines */}
            <div className="space-y-3 text-[15px] leading-relaxed">
              <p>
                <span className="font-bold text-white">Release Date: </span>
                <span className="text-white/90">{releaseDateWords}</span>
              </p>

              <p>
                <span className="font-bold text-white">Album: </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAlbum(albumLabel);
                  }}
                  className="font-bold text-[#F5BE3F] transition hover:text-[#FFD700] hover:underline"
                >
                  {albumLabel}
                </button>
              </p>

              <p>
                <span className="font-bold text-white">Producer: </span>
                <span className="text-white/90">{producerDisplay}</span>
              </p>

              <p>
                <span className="font-bold text-white">Genre: </span>
                <span className="text-white/90">{genreLabel}</span>
              </p>

              <p className="pt-1 text-[14px] text-white/80">
                <span className="font-bold text-white">Copyright: </span>
                <span>
                  ℗ {releaseYear} {productionName}
                </span>
              </p>
            </div>

            {/* 10 & 11. Stats Grid */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-6 pt-2">
              <div>
                <p className="text-sm font-bold text-[#F5BE3F]">Total Plays</p>
                <p className="mt-1.5 font-mono-tabular text-[26px] font-black leading-none tracking-tight text-white sm:text-[30px]">
                  {formatSpacedCount(totalPlaysLive)}
                </p>
              </div>

              <div>
                <p className="text-sm font-bold text-[#F5BE3F]">Likes</p>
                <p className="mt-1.5 font-mono-tabular text-[26px] font-black leading-none tracking-tight text-white sm:text-[30px]">
                  {formatSpacedCount(totalLikesLive)}
                </p>
              </div>

              <button
                type="button"
                disabled={!song}
                onClick={() => {
                  if (!song || reuppedIds.has(song.id)) return;
                  setReuppedIds((prev) => new Set(prev).add(song.id));
                  onReupSong(song);
                }}
                className="text-left transition hover:opacity-85 disabled:opacity-50"
              >
                <p className="text-sm font-bold text-[#F5BE3F]">
                  Re-Ups{song && reuppedIds.has(song.id) ? ' ✓' : ''}
                </p>
                <p className="mt-1.5 font-mono-tabular text-[26px] font-black leading-none tracking-tight text-white sm:text-[30px]">
                  {formatSpacedCount(totalReupsLive)}
                </p>
              </button>

              <div>
                <p className="text-sm font-bold text-[#F5BE3F]">Playlist Adds</p>
                <p className="mt-1.5 font-mono-tabular text-[26px] font-black leading-none tracking-tight text-white sm:text-[30px]">
                  {formatSpacedCount(totalPlaylistAddsLive)}
                </p>
              </div>
            </div>

            {/* 12. Report Content */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setReportOpen((p) => !p)}
                className="inline-flex items-center gap-2 py-1.5 text-[15px] font-bold text-white/80 transition hover:text-white"
              >
                <Flag className="h-4 w-4 text-white/60" />
                <span>Report Content</span>
              </button>

              {reportOpen && song && (
                <div className="mt-3 space-y-2.5 rounded-2xl border border-white/15 bg-[#0A0A0A] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Reason for report</span>
                    <button type="button" onClick={() => setReportOpen(false)}>
                      <X className="h-4 w-4 text-white/50 hover:text-white" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Copyright infringement, wrong metadata, broken audio..."
                    className="min-h-[40px] w-full rounded-xl border border-white/15 bg-black px-3 text-xs text-white focus:border-[#F5BE3F] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!reportReason.trim()}
                    onClick={async () => {
                      await onReportSong(song, reportReason.trim());
                      setReportReason('');
                      setReportOpen(false);
                    }}
                    className="min-h-[38px] w-full rounded-xl bg-[#F5BE3F] text-xs font-black text-black transition hover:bg-[#FFD700] disabled:opacity-40"
                  >
                    SUBMIT REPORT
                  </button>
                </div>
              )}
            </div>

            {/* 13. More from artist */}
            <div className="pt-4">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-black tracking-tight text-white">More from artist</h2>
                <button
                  type="button"
                  onClick={onViewUploaderProfile}
                  className="inline-flex items-center gap-0.5 text-xs font-extrabold uppercase tracking-wider text-white/65 transition hover:text-[#F5BE3F]"
                >
                  <span>VISIT PROFILE</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {moreFromArtistSongs.length > 0 && (
                <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2">
                  {moreFromArtistSongs.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTrackFromList(item)}
                      className="group w-34 shrink-0 text-left"
                    >
                      <CoverArtwork
                        coverDataUrl={item.coverDataUrl}
                        alt={item.title}
                        imgClassName="object-cover transition-transform duration-300 group-hover:scale-105"
                        className="aspect-square w-34 rounded-xl"
                      />
                      <p className="mt-2 truncate text-xs font-bold text-white">{item.title}</p>
                      <p className="truncate text-[11px] text-white/55">{item.artist}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </section>
      </div>

      {/* Sleek Glass More Options Bottom Sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setMoreOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-slide-up w-full max-w-md rounded-t-3xl border border-[#FFD700]/40 bg-[#0D0D0D]/95 p-5 text-white backdrop-blur-xl sm:rounded-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-white">{displayTitle}</p>
                <p className="truncate text-xs text-[#A1A1AA]">{artistDisplay}</p>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close options"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {onCycleRepeatMode && (
                <button
                  type="button"
                  onClick={() => onCycleRepeatMode()}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 text-left text-xs font-bold text-white transition hover:border-[#FFD700]/50 hover:text-[#FFD700]"
                >
                  <span className="flex items-center gap-3">
                    {repeatMode === 'repeat-one' ? (
                      <Repeat1 className="h-4 w-4 text-[#FFD700]" />
                    ) : (
                      <Repeat
                        className={`h-4 w-4 ${isRepeatActive ? 'text-[#FFD700]' : 'text-white/70'}`}
                      />
                    )}
                    <span>Repeat Mode</span>
                  </span>
                  <span className="uppercase tracking-wider text-[#FFD700]">
                    {repeatMode === 'repeat-one'
                      ? 'One'
                      : repeatMode === 'repeat-all'
                        ? 'All'
                        : repeatMode === 'shuffle'
                          ? 'Shuffle'
                          : 'Off'}
                  </span>
                </button>
              )}
              <button
                type="button"
                disabled={!song}
                onClick={() => {
                  setMoreOpen(false);
                  onOpenLyrics();
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-left text-xs font-bold text-white transition hover:border-[#FFD700]/50 hover:text-[#FFD700] disabled:opacity-40"
              >
                <ListMusic className="h-4 w-4 text-[#FFD700]" />
                <span>Open Full Lyrics</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onViewUploaderProfile();
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-left text-xs font-bold text-white transition hover:border-[#FFD700]/50 hover:text-[#FFD700]"
              >
                <User className="h-4 w-4 text-[#FFD700]" />
                <span>View Artist Profile</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  detailsRef.current?.scrollIntoView({behavior: 'smooth'});
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-left text-xs font-bold text-white transition hover:border-[#FFD700]/50 hover:text-[#FFD700]"
              >
                <ChevronDown className="h-4 w-4 text-[#FFD700]" />
                <span>Song Details &amp; Credits</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setReportOpen(true);
                  setTimeout(() => detailsRef.current?.scrollIntoView({behavior: 'smooth'}), 60);
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-left text-xs font-bold text-white/80 transition hover:border-white/30 hover:text-white"
              >
                <Flag className="h-4 w-4 text-white/60" />
                <span>Report Content</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULLSCREEN ZOOMED MODE — Tap Cover Once to Enter | Swipe Down / Down Arrow / Back to Close | Pinch up to 3X */}
      {zoomedMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed Cover Mode"
          className="fixed inset-0 z-[45] overflow-hidden bg-black text-white"
        >
          {/* Background: pure #000000 for default cover, subtle dark cover blur only for custom art (NO gold halo) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden bg-black"
          >
            {hasCustomCover && (
              <>
                <img
                  src={blurredBgSrc}
                  alt=""
                  className="h-full w-full scale-125 object-cover opacity-40 blur-3xl"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/25 to-black/85" />
              </>
            )}
          </div>

          {/* Edge-to-edge full-screen sharp pinch-zoom cover */}
          <div className="absolute inset-0">
            <PinchZoomCover
              coverDataUrl={coverDataUrl}
              alt={displayTitle}
              maxScale={3}
              fillMode="fullscreen"
              onSwipeDown={closeZoomedMode}
              onDoubleTapLike={handleCoverDoubleTapLike}
              onScaleChange={setFullscreenZoomScale}
              className="h-full w-full"
            />
          </div>

          {/* Top overlay: [Down arrow] [NOW PLAYING small] [Queue icon] */}
          <header
            className={`absolute top-0 left-0 right-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/80 via-black/35 to-transparent px-4 pb-8 pt-4 transition-opacity duration-200 ${
              fullscreenZoomScale > 1.08 ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={closeZoomedMode}
              aria-label="Close Zoomed Mode"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-md transition hover:border-[#FFD700]/60 hover:text-[#FFD700] active:scale-95"
            >
              <ChevronDown className="h-6 w-6" />
            </button>

            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/90 drop-shadow">
              NOW PLAYING
            </span>

            <button
              type="button"
              onClick={() => setZoomedQueueOpen((p) => !p)}
              aria-label="Open Playback Queue"
              className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition active:scale-95 ${
                zoomedQueueOpen
                  ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                  : 'border-white/15 bg-black/50 text-white hover:border-[#FFD700]/60 hover:text-[#FFD700]'
              }`}
            >
              <ListMusic className="h-5 w-5" />
            </button>
          </header>

          {/* Optional inline Queue drawer in Zoomed Mode */}
          {zoomedQueueOpen && fullscreenZoomScale <= 1.08 && (
            <div className="absolute top-18 left-4 right-4 z-30 mx-auto max-w-md rounded-2xl border border-[#FFD700]/40 bg-black/85 p-3.5 backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFD700]">
                  Up Next ({queueSongs.length})
                </p>
                <button
                  type="button"
                  onClick={() => setZoomedQueueOpen(false)}
                  className="text-xs font-semibold text-white/65 hover:text-white"
                >
                  Close
                </button>
              </div>
              <div className="max-h-52 divide-y divide-white/[0.08] overflow-y-auto">
                {queueSongs.map((qSong) => {
                  const active = song?.id === qSong.id;
                  return (
                    <button
                      key={qSong.id}
                      type="button"
                      onClick={() => {
                        onSelectTrackFromList(qSong);
                        setZoomedQueueOpen(false);
                      }}
                      className="flex w-full items-center gap-3 py-2 text-left hover:bg-white/[0.04]"
                    >
                      <CoverArtwork
                        coverDataUrl={qSong.coverDataUrl}
                        alt={qSong.title}
                        className="h-9 w-9 shrink-0 rounded-md"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-xs font-bold ${
                            active ? 'text-[#FFD700]' : 'text-white'
                          }`}
                        >
                          {qSong.title}
                        </p>
                        <p className="truncate text-[11px] text-white/60">{qSong.artist}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom overlay on cover: [Title BIG white bold] [Artist grey] [Feat. GOLD] + [Waveform] + [Prev / BIG WHITE Play / Next] */}
          <div
            className={`absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-5 pb-7 pt-18 transition-opacity duration-200 ${
              fullscreenZoomScale > 1.08 ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <div className="mx-auto max-w-lg space-y-4">
              <div className="space-y-0.5">
                <h2 className="line-clamp-1 text-[28px] font-extrabold leading-tight tracking-tight text-white drop-shadow-md">
                  {displayTitle}
                </h2>
                <p className="truncate text-[15px] font-semibold text-[#D1D5DB]">
                  {displayArtist}
                </p>
                {featuredArtists && (
                  <p className="truncate text-[13px] font-semibold">
                    <span className="text-[#9CA3AF]">Feat. </span>
                    <span className="font-bold text-[#FFD700]">{featuredArtists}</span>
                  </p>
                )}
              </div>

              <div>
                <div
                  ref={zoomedWaveformRef}
                  role="slider"
                  tabIndex={0}
                  aria-label="Waveform Scrub Bar"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(activeDuration)}
                  aria-valuenow={Math.round(clampedCurrent)}
                  onClick={(e) => seekFromClientX(e.clientX, zoomedWaveformRef)}
                  onPointerDown={(e) => seekFromClientX(e.clientX, zoomedWaveformRef)}
                  onPointerMove={(e) => {
                    if (e.buttons === 1) seekFromClientX(e.clientX, zoomedWaveformRef);
                  }}
                  onTouchMove={(e) => {
                    if (e.touches[0]) seekFromClientX(e.touches[0].clientX, zoomedWaveformRef);
                  }}
                  onKeyDown={(e) => {
                    if (!song || activeDuration <= 0) return;
                    if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      onSeek(Math.min(activeDuration, clampedCurrent + 5));
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      onSeek(Math.max(0, clampedCurrent - 5));
                    }
                  }}
                  className="flex h-[48px] cursor-pointer items-end gap-[2px] select-none"
                >
                  {waveformBars.map((heightPct, i) => {
                    const barPct = (i + 0.5) / waveformBars.length;
                    const filled = progressRatio > 0 && barPct <= progressRatio;
                    return (
                      <span
                        key={i}
                        style={{height: `${heightPct}%`}}
                        className={`min-w-[1px] flex-1 rounded-t-[1px] ${
                          filled ? 'bg-[#FF7A00]' : 'bg-[#3A3A3A]'
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="mt-2 flex items-center justify-between font-mono-tabular text-[13px] font-bold text-white">
                  <span>{formatTime(clampedCurrent)}</span>
                  <span>{formatTime(activeDuration)}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-10">
                <button
                  type="button"
                  onClick={onPrevious}
                  aria-label="Previous track"
                  className="flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-95"
                >
                  <SkipBack className="h-7 w-7 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-full bg-white text-black shadow-2xl transition hover:scale-[1.03] active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="h-8 w-8 fill-current" />
                  ) : (
                    <Play className="ml-1 h-8 w-8 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next track"
                  className="flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-95"
                >
                  <SkipForward className="h-7 w-7 fill-current" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
