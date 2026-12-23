import {
  ArrowRight,
  Cast,
  Check,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
} from 'lucide-react';
import {useState} from 'react';
import type {RepeatMode, Song} from '../types/music';
import {
  ACCENT_COLOR_HEX,
  DEFAULT_STUDIO_STYLE,
  type StudioStyleConfig,
} from '../types/studioStyle';
import {CoverArtwork} from './CoverArtwork';
import {LoveButton} from './LoveButton';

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
  studioStyle?: StudioStyleConfig;
  onTogglePlay: () => void;
  onToggleLove: () => void;
  onOpenPlaylistPicker?: (song: Song) => void;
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
  studioStyle = DEFAULT_STUDIO_STYLE,
  onTogglePlay,
  onToggleLove,
  onOpenPlaylistPicker,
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

  const artistDisplay = currentSong ? currentSong.artist : 'SibaTune';
  const btnCfg = studioStyle.buttons;

  const miniPlayClass = (() => {
    const dim =
      btnCfg.playSize === 'small'
        ? 'h-8 w-8'
        : btnCfg.playSize === 'big'
          ? 'h-10 w-10'
          : 'h-9 w-9';
    switch (btnCfg.playStyle) {
      case 'electric-blue-circle':
        return `${dim} rounded-full bg-gradient-to-br from-[#FFD700] to-[#D49818] text-black shadow-[0_0_12px_rgba(255,215,0,0.55)]`;
      case 'white-circle':
        return `${dim} rounded-full bg-white text-black`;
      case 'black-gold-border':
        return `${dim} rounded-full border-2 border-[#FFD700] bg-black text-[#FFD700]`;
      case 'glowing-neon':
        return `${dim} rounded-full border border-[#FFD700] bg-[#141006] text-[#FFD700] animate-play-neon`;
      case 'square':
        return `${dim} rounded-lg bg-[#FFD700] text-black`;
      default:
        return `${dim} rounded-full text-white hover:opacity-85`;
    }
  })();

  return (
    <>
      {/* Pure Black Mini-Player directly above BottomNav */}
      <section
        aria-label="Mini Music Player"
        className="fixed bottom-16 left-0 right-0 z-30 mx-auto max-w-4xl overflow-hidden border-t border-white/10 bg-black"
      >
        <div className="flex h-[58px] items-center justify-between gap-2.5 px-3">
          {/* Left: Cover + Title + Artist */}
          <button
            type="button"
            onClick={onOpenNowPlaying}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <CoverArtwork
              coverDataUrl={coverDataUrl}
              alt={currentSong?.title ?? 'Current song cover'}
              watermarkSize="xs"
              className="h-11 w-11 shrink-0 rounded-[8px]"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold leading-tight text-white">
                {currentSong ? currentSong.title : 'Tap any song to play'}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium leading-tight text-[#FFC107]">
                {artistDisplay}
                {isLoadingAudio ? ' · Buffering...' : ''}
                {isCurrentDownloaded ? ' · Offline' : ''}
              </p>
            </div>
          </button>

          {/* Right: Exact 3 Clean Icons -> Cast, +, Play/Pause */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Cast & Playback Options"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <Cast className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => {
                if (currentSong && onOpenPlaylistPicker) {
                  onOpenPlaylistPicker(currentSong);
                } else {
                  onToggleLove();
                }
              }}
              aria-label={isLoved ? 'Saved to library' : 'Add to playlist'}
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                isLoved
                  ? 'border-[#FFD700] bg-[#FFD700] text-black'
                  : 'border-white/55 text-white hover:border-[#FFD700] hover:text-[#FFD700]'
              }`}
            >
              {isLoved ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <Plus className="h-4 w-4" strokeWidth={2.4} />}
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className={`flex items-center justify-center transition active:scale-95 ${miniPlayClass}`}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>
          </div>
        </div>

        {/* Thin progress line along bottom edge */}
        <div className="h-[2px] w-full bg-white/15">
          <div
            style={{
              width: `${progressPercent}%`,
              backgroundColor: 'var(--ay-main, #FFD700)',
            }}
            className="h-full transition-[width] duration-150"
          />
        </div>
      </section>

      {/* Cast / Player Options Sheet */}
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
                {currentSong ? currentSong.title : 'SibaTune Player'}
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
                      colorScheme={btnCfg.likeColor}
                      animationStyle={btnCfg.likeAnimation}
                      onToggle={onToggleLove}
                      size="md"
                    />
                    <span className="sr-only" style={{color: ACCENT_COLOR_HEX[btnCfg.actionColor]}} />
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
