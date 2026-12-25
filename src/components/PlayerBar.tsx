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
import {PlayingEqualizer} from './PlayingEqualizer';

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

  return (
    <>
      {/* Pure #0A0A0A Mini-Player directly above BottomNav */}
      <section
        aria-label="Mini Music Player"
        className="fixed bottom-16 left-0 right-0 z-30 mx-auto max-w-xl overflow-hidden border-t border-white/[0.08] bg-[#0A0A0A]/95 backdrop-blur-md"
      >
        <div className="flex h-[60px] items-center justify-between gap-3 px-5">
          {/* Left: Square Cover + Title + Artist */}
          <button
            type="button"
            onClick={onOpenNowPlaying}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <CoverArtwork
              coverDataUrl={coverDataUrl}
              alt={currentSong?.title ?? 'Current song cover'}
              watermarkSize="xs"
              className="h-11 w-11 shrink-0 rounded-[10px]"
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-[15px] font-semibold leading-tight text-white">
                  {currentSong ? currentSong.title : 'Tap any song to play'}
                </p>
                <PlayingEqualizer isPlaying={Boolean(currentSong && isPlaying)} />
              </div>
              <p className="mt-0.5 truncate text-[12px] font-normal leading-tight text-[#9E9EA6]">
                {artistDisplay}
                {isLoadingAudio ? ' · Buffering...' : ''}
                {isCurrentDownloaded ? ' · Offline' : ''}
              </p>
            </div>
          </button>

          {/* Right: Cast, Save, Gold Gradient Play */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Cast & Playback Options"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/75 transition hover:text-white"
            >
              <Cast className="h-5 w-5" strokeWidth={1.75} />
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
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/75 transition hover:text-white"
            >
              {isLoved ? (
                <Check className="h-5 w-5 text-white" strokeWidth={2.2} />
              ) : (
                <Plus className="h-5 w-5" strokeWidth={1.75} />
              )}
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="siba-gold-gradient flex h-9 w-9 items-center justify-center rounded-full text-black transition active:scale-95"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-black" strokeWidth={1.75} />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-black" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Thin progress line along bottom edge */}
        <div className="h-[2px] w-full bg-white/10">
          <div
            style={{width: `${progressPercent}%`}}
            className="siba-gold-gradient h-full transition-[width] duration-150"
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
