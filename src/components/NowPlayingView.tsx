import {ChevronLeft, MessageCircle, Pause, Play, SkipBack, SkipForward, Volume1, Volume2} from 'lucide-react';
import {formatCompactCount} from '../data/socialSeed';
import type {RepeatMode, Song} from '../types/music';
import {ElectricALogo} from './ElectricALogo';
import {LoveButton} from './LoveButton';
import {VerifiedBadge} from './VerifiedBadge';

interface NowPlayingViewProps {
  isOpen: boolean;
  song: Song | null;
  fallbackTitle?: string;
  fallbackArtist?: string;
  coverDataUrl?: string;
  playCount?: number;
  artistVerified?: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  repeatMode: RepeatMode;
  isLoved: boolean;
  loveCount: number;
  onClose: () => void;
  onTogglePlay: () => void;
  onToggleLove: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleRepeat: () => void;
  onOpenLyrics: () => void;
  onOpenComments: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function NowPlayingView({
  isOpen,
  song,
  fallbackTitle,
  fallbackArtist,
  coverDataUrl,
  playCount = 0,
  artistVerified = false,
  isPlaying,
  currentTime,
  duration,
  volume,
  repeatMode,
  isLoved,
  loveCount,
  onClose,
  onTogglePlay,
  onToggleLove,
  onPrevious,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleRepeat,
  onOpenLyrics,
  onOpenComments,
}: NowPlayingViewProps) {
  if (!isOpen) return null;

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const progressPercent = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;
  const volumePercent = Math.round(Math.max(0, Math.min(1, volume)) * 100);
  const displayArtist = song ? song.artist : (fallbackArtist || 'AYBULLO');
  const effectiveVerified = artistVerified || displayArtist.toLowerCase().includes('aybullo');

  const lyricLines = song?.lyrics
    ? song.lyrics
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const repeatLabel =
    repeatMode === 'shuffle'
      ? 'MODE: SHUFFLE'
      : repeatMode === 'repeat-all'
        ? 'MODE: REPEAT ALL'
        : repeatMode === 'repeat-one'
          ? 'MODE: REPEAT ONE'
          : 'MODE: OFF';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Now Playing"
      className="fixed top-0 left-0 right-0 bottom-16 z-40 flex flex-col overflow-y-auto bg-black px-6 py-4 text-white"
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between">
        {/* Top bar: Back arrow left, centered "Now Playing" */}
        <header className="relative flex items-center justify-center py-1">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="absolute left-0 flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-white/10"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <span className="text-[15px] font-semibold tracking-wide text-white">Now Playing</span>
        </header>

        {/* Big Centered Cover */}
        <div className="mt-6 flex flex-col items-center">
          <div className="flex h-64 w-64 items-center justify-center overflow-hidden rounded-[26px] border border-[#00D4FF]/30 bg-black shadow-[0_0_32px_rgba(0,212,255,0.22)] sm:h-72 sm:w-72">
            {coverDataUrl ? (
              <img src={coverDataUrl} alt={song?.title ?? 'Now Playing cover'} className="h-full w-full object-cover" />
            ) : (
              <ElectricALogo className="h-full w-full" />
            )}
          </div>

          <div className="mt-7 flex w-full items-center justify-between gap-3">
            <div className="min-w-0 flex-1 text-left">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E69324]">
                NOW PLAYING
              </p>
              <h1 className="mt-1 truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {song ? song.title : (fallbackTitle || 'Aybullo - Imali feat. Nombuso')}
              </h1>
              <div className="mt-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/70">
                <span className="flex items-center gap-1 truncate">
                  <span className="truncate">{displayArtist}</span>
                  {effectiveVerified && <VerifiedBadge size="xs" />}
                </span>
                <span className="shrink-0 font-mono-tabular text-[#F5BE3F]">
                  · {formatCompactCount(playCount)} plays
                </span>
              </div>
            </div>

            <LoveButton
              isLoved={isLoved}
              count={loveCount}
              onToggle={onToggleLove}
              size="lg"
              className="shrink-0"
            />
          </div>
        </div>

        {/* Progress + Transport + Unified Phone Volume */}
        <div className="mt-6 space-y-6">
          <div>
            <input
              type="range"
              aria-label="Seek track position"
              min={0}
              max={safeDuration || 100}
              step={0.5}
              value={safeDuration > 0 ? Math.min(currentTime, safeDuration) : 0}
              disabled={!song || safeDuration === 0}
              onChange={(e) => onSeek(Number(e.target.value))}
              style={{
                background: `linear-gradient(to right, #F5BE3F ${progressPercent}%, #262626 ${progressPercent}%)`,
              }}
              className="gold-range h-1.5 w-full rounded-full disabled:opacity-40"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-white/60 font-mono-tabular">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(safeDuration)}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-10">
            <button
              type="button"
              onClick={onPrevious}
              aria-label="Previous track"
              className="flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-95"
            >
              <SkipBack className="h-7 w-7 fill-white" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F5C143] text-black gold-btn-glow transition hover:bg-[#FFD05B] active:scale-95"
            >
              {isPlaying ? (
                <Pause className="h-7 w-7 fill-black text-black" />
              ) : (
                <Play className="ml-0.5 h-7 w-7 fill-black text-black" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-95"
            >
              <SkipForward className="h-7 w-7 fill-white" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onVolumeChange(volume > 0 ? 0 : 0.5)}
              aria-label="Mute or lower volume"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/55 transition hover:text-white"
            >
              <Volume1 className="h-5 w-5" />
            </button>

            <input
              type="range"
              aria-label="System and app volume"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              style={{
                background: `linear-gradient(to right, #F5BE3F ${volumePercent}%, #262626 ${volumePercent}%)`,
              }}
              className="gold-range h-1.5 w-full rounded-full"
            />

            <button
              type="button"
              onClick={() => onVolumeChange(1)}
              aria-label="Maximum volume"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/75 transition hover:text-white"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Lyric Preview, Comments & Repeat Row at Bottom */}
        <div className="mt-6 border-t border-white/10 pt-4 pb-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenLyrics}
                disabled={!song}
                className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E69324] hover:text-[#FFD05B] disabled:opacity-40"
              >
                LYRICS
              </button>
              <button
                type="button"
                onClick={onOpenComments}
                disabled={!song}
                className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#00E5FF] hover:text-white disabled:opacity-40"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>COMMENTS</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onToggleRepeat}
              className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/60 hover:text-[#F5BE3F]"
            >
              {repeatLabel}
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenLyrics}
            disabled={!song}
            className="mt-3 w-full space-y-1.5 text-center disabled:opacity-50"
          >
            {lyricLines.length > 0 ? (
              lyricLines.map((line, idx) => (
                <p key={idx} className="truncate text-sm text-white/65">
                  {line}
                </p>
              ))
            ) : (
              <p className="text-sm text-white/50">
                {song?.isInstrumental
                  ? 'Instrumental track — tap to add notes'
                  : 'Tap LYRICS to view or add lyrics'}
              </p>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
