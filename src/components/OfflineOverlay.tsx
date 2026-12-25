import {Loader2, Pause, Play, RefreshCw, SkipBack, SkipForward, WifiOff} from 'lucide-react';
import type {Song} from '../types/music';
import {CoverArtwork} from './CoverArtwork';

interface OfflineOverlayProps {
  downloads: Song[];
  currentSongId: string | null;
  isPlaying: boolean;
  checking: boolean;
  onRetry: () => void;
  onPlaySong: (song: Song) => void;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function OfflineOverlay({
  downloads,
  currentSongId,
  isPlaying,
  checking,
  onRetry,
  onPlaySong,
  onTogglePlay,
  onPrevious,
  onNext,
}: OfflineOverlayProps) {
  return (
    <section
      aria-label="You are offline"
      className="flex min-h-[65vh] flex-col items-center px-2 pt-10 pb-8 text-white"
    >
      {/* Centered Audiomack-style Gold/Black Offline Message */}
      <div className="flex flex-col items-center text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[#FFC107]/40 bg-[#141108]">
          <WifiOff className="h-12 w-12 text-[#FFC107]" strokeWidth={2.2} />
        </div>
        <h2 className="font-numbers mt-5 text-[24px] font-black text-white">
          You are offline
        </h2>
        <p className="mt-1.5 max-w-xs text-[14px] text-[#A1A1AA]">
          Connect to the internet to browse.
        </p>

        <button
          type="button"
          disabled={checking}
          onClick={onRetry}
          className="mt-5 inline-flex min-h-[46px] min-w-[160px] items-center justify-center gap-2 rounded-full bg-[#FFC107] px-6 text-[14px] font-black text-black transition hover:bg-[#FFD038] active:scale-95 disabled:opacity-70"
        >
          {checking ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span>{checking ? 'Checking...' : 'Retry'}</span>
        </button>
      </div>

      {/* Offline Music Section — ONLY genuinely downloaded IndexedDB content */}
      <div className="mt-10 w-full space-y-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <h3 className="font-numbers text-[16px] font-black uppercase tracking-wider text-white">
            Offline Music
          </h3>
          <span className="text-[11px] font-bold text-[#FFC107]">
            {downloads.length} saved
          </span>
        </div>

        {downloads.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0D0D0D] px-5 py-8 text-center">
            <p className="text-[14px] font-bold text-white">No downloaded songs yet</p>
            <p className="mt-1 text-[12px] text-[#8E8E93]">
              Download songs or audiobooks while online to play them offline.
            </p>
          </div>
        ) : (
          <>
            {/* Quick Prev / Play-Pause / Next controls */}
            <div className="flex items-center justify-center gap-4 py-1">
              <button
                type="button"
                onClick={onPrevious}
                aria-label="Previous downloaded track"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#141414] text-white"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentSongId) onTogglePlay();
                  else if (downloads[0]) onPlaySong(downloads[0]);
                }}
                aria-label={isPlaying ? 'Pause' : 'Play offline music'}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFC107] text-black"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5 fill-black" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-black" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next downloaded track"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#141414] text-white"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-[#0B0B0B] px-3">
              {downloads.map((item) => {
                const active = currentSongId === item.id;
                const playing = active && isPlaying;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (active ? onTogglePlay() : onPlaySong(item))}
                    className="flex w-full items-center gap-3 py-3 text-left transition active:opacity-80"
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-black">
                      <CoverArtwork
                        coverDataUrl={item.coverDataUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[14px] font-bold ${
                          active ? 'text-[#FFC107]' : 'text-white'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="truncate text-[12px] text-[#A1A1AA]">
                        {item.author || item.artist}
                        {item.mediaType === 'audiobook' ? ' · Audiobook' : ''}
                      </p>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFC107] text-black">
                      {playing ? (
                        <Pause className="h-4 w-4 fill-black" />
                      ) : (
                        <Play className="ml-0.5 h-4 w-4 fill-black" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
