import {
  ArrowRight,
  MoreVertical,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
} from 'lucide-react';
import {useState} from 'react';
import type {RepeatMode, Song} from '../types/music';
import {ElectricALogo} from './ElectricALogo';
import {LoveButton} from './LoveButton';
import {VerifiedBadge} from './VerifiedBadge';

interface PlayerBarProps {
  currentSong: Song | null;
  coverDataUrl?: string;
  isPlaying: boolean;
  isLoadingAudio: boolean;
  currentTime: number;
  duration: number;
  repeatMode: RepeatMode;
  isCurrentDownloaded: boolean;
  isLoved: boolean;
  loveCount: number;
  onTogglePlay: () => void;
  onToggleLove: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onCycleRepeatMode: () => void;
  onOpenLyrics: () => void;
  onOpenNowPlaying: () => void;
  onDownloadCurrent: () => void;
}

export function PlayerBar({
  currentSong,
  coverDataUrl,
  isPlaying,
  isLoadingAudio,
  currentTime,
  duration,
  repeatMode,
  isCurrentDownloaded,
  isLoved,
  loveCount,
  onTogglePlay,
  onToggleLove,
  onPrevious,
  onNext,
  onCycleRepeatMode,
  onOpenLyrics,
  onOpenNowPlaying,
  onDownloadCurrent,
}: PlayerBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const progressPercent = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;

  const modeInfo =
    repeatMode === 'shuffle'
      ? {label: 'Shuffle', Icon: Shuffle}
      : repeatMode === 'repeat-all'
        ? {label: 'Repeat All', Icon: Repeat}
        : repeatMode === 'repeat-one'
          ? {label: 'Repeat One', Icon: Repeat1}
          : {label: 'Off (In Order)', Icon: ArrowRight};

  const ModeIcon = modeInfo.Icon;
  const artistDisplay = currentSong ? currentSong.artist : 'AYBULLO';
  const showVerified = artistDisplay.toLowerCase().includes('aybullo');

  return (
    <>
      {/* Floating gold circle button above the right side of bottom mini player */}
      <button
        type="button"
        onClick={onCycleRepeatMode}
        aria-label={`Playback mode: ${modeInfo.label}. Tap to switch.`}
        title={`Mode: ${modeInfo.label}`}
        className="fixed bottom-[140px] right-4 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#F5C143] text-black shadow-xl gold-btn-glow transition hover:bg-[#FFD05B] active:scale-95 sm:right-6"
      >
        <ModeIcon className="h-6 w-6 text-black" strokeWidth={2.4} />
      </button>

      {/* Bottom Mini Player ROW sitting directly above BottomNav */}
      <section
        aria-label="Mini Music Player"
        className="fixed bottom-16 left-0 right-0 z-30 border-t border-white/15 bg-[#0A0A0A]/98 backdrop-blur-lg"
      >
        {/* Thin gold progress line along top edge */}
        <div className="h-[2px] w-full bg-white/15">
          <div
            className="h-full bg-[#F5C143] transition-[width] duration-150"
            style={{width: `${progressPercent}%`}}
          />
        </div>

        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-3 sm:px-5">
          {/* Left: Cover + Song name + Artist name (tap to open Now Playing) */}
          <button
            type="button"
            onClick={onOpenNowPlaying}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#00D4FF]/25 bg-black">
              {coverDataUrl ? (
                <img
                  src={coverDataUrl}
                  alt={currentSong?.title ?? 'Current song cover'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ElectricALogo compact className="h-full w-full" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {currentSong ? currentSong.title : 'Tap any song to play'}
              </p>
              <p className="flex items-center gap-1 truncate text-xs font-medium text-[#F5C143]">
                <span className="truncate">{artistDisplay}</span>
                {showVerified && <VerifiedBadge size="xs" />}
                {isLoadingAudio ? ' · Loading...' : ''}
                {isCurrentDownloaded ? ' · DOWNLOADED' : ''}
              </p>
            </div>
          </button>

          {/* Right: Red Electric Love Button + Play/Pause circle outline button + 3 dots */}
          <div className="flex shrink-0 items-center gap-1">
            {currentSong && (
              <LoveButton
                isLoved={isLoved}
                count={loveCount}
                onToggle={onToggleLove}
                size="sm"
                className="px-1.5"
              />
            )}

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-white transition hover:border-[#F5C143] hover:text-[#F5C143] active:scale-95"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Player options"
              className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
          </div>
        </div>
      </section>

      {/* Mini Player 3-Dots Menu */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Player Controls Menu"
          onClick={() => setMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 gold-glow sm:rounded-2xl"
          >
            <div className="mb-4 border-b border-white/10 pb-3">
              <p className="truncate text-sm font-bold text-white">
                {currentSong ? currentSong.title : 'AYBULLO Player'}
              </p>
              <p className="mt-0.5 text-xs text-[#F5BE3F]">
                Mode: {modeInfo.label}
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenNowPlaying();
                }}
                className="min-h-[44px] w-full rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
              >
                OPEN NOW PLAYING
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onPrevious();
                  }}
                  className="min-h-[44px] rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                >
                  PREVIOUS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNext();
                  }}
                  className="min-h-[44px] rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                >
                  NEXT
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onCycleRepeatMode();
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                MODE: {modeInfo.label.toUpperCase()} (TAP TO CHANGE)
              </button>

              {currentSong && (
                <>
                  <div className="flex min-h-[46px] w-full items-center justify-between rounded-xl border border-white/15 bg-black px-3 py-1">
                    <span className="pl-1 text-xs font-bold tracking-wider text-white">
                      {isLoved ? 'LOVED · LIKED SONGS' : 'LOVE SONG'}
                    </span>
                    <LoveButton
                      isLoved={isLoved}
                      count={loveCount}
                      onToggle={onToggleLove}
                      size="md"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDownloadCurrent();
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                  >
                    {isCurrentDownloaded ? 'DOWNLOADED' : 'DOWNLOAD'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenLyrics();
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                  >
                    LYRICS
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-white/70 hover:text-white"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
