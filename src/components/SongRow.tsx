import {Download, Lock, MessageCircle, MoreVertical, Play} from 'lucide-react';
import {useState} from 'react';
import {formatCompactCount} from '../data/socialSeed';
import type {Song} from '../types/music';
import {ElectricALogo} from './ElectricALogo';
import {LoveButton} from './LoveButton';
import {VerifiedBadge} from './VerifiedBadge';

interface SongRowProps {
  song: Song;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  isDownloading: boolean;
  isLoved: boolean;
  loveCount: number;
  playCount?: number;
  artistVerified?: boolean;
  isLatestDrop?: boolean;
  offlineInfo?: {sizeBytes: number; fileName: string; savedAt: number};
  onPlay: (song: Song) => void;
  onToggleLove: (song: Song) => void;
  onDownload: (song: Song) => void;
  onAttachFile: (song: Song) => void;
  onOpenLyrics: (song: Song) => void;
  onOpenComments?: (song: Song) => void;
  onDelete: (song: Song) => void;
}

export function SongRow({
  song,
  index,
  isActive,
  isPlaying,
  isDownloading,
  isLoved,
  loveCount,
  playCount = 0,
  artistVerified = false,
  isLatestDrop = false,
  offlineInfo,
  onPlay,
  onToggleLove,
  onDownload,
  onAttachFile,
  onOpenLyrics,
  onOpenComments,
  onDelete,
}: SongRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isTrackPlaying = isActive && isPlaying;
  const isDownloaded = Boolean(offlineInfo);
  const trackNumber = (index + 1).toString().padStart(2, '0');
  const effectiveArtistVerified =
    artistVerified || song.artist.toLowerCase().includes('aybullo');

  return (
    <>
      <div
        className={`flex items-center gap-3 border-b border-white/[0.08] py-2.5 px-1 transition ${
          isActive ? 'bg-[#14110A]/70 rounded-xl px-2 border-transparent' : 'hover:bg-white/[0.03]'
        }`}
      >
        {/* Tap row body (cover + title/artist) to Play / Pause */}
        <button
          type="button"
          onClick={() => onPlay(song)}
          className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
        >
          {/* Left Cover: song pic if present, otherwise Electric A Logo */}
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#00D4FF]/20 bg-black">
            {song.coverDataUrl ? (
              <img
                src={song.coverDataUrl}
                alt={song.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <ElectricALogo compact className="h-full w-full" />
            )}
          </div>

          {/* Middle Song Name + Artist Name + Plays + Pinned/Latest */}
          <div className="min-w-0 flex-1">
            <p
              className={`truncate text-sm font-bold sm:text-[15px] ${
                isActive ? 'text-[#F5BE3F]' : 'text-white'
              }`}
            >
              {song.title}
            </p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-white/65">
              <span className="truncate">{song.artist}</span>
              {effectiveArtistVerified && <VerifiedBadge size="xs" />}
              {song.pinned && (
                <span className="ml-1 shrink-0 font-bold text-[#F5BE3F]">
                  · {trackNumber}
                </span>
              )}
              {!song.pinned && (
                <span className="ml-1 shrink-0 text-white/45">
                  · {trackNumber}
                </span>
              )}
              {isLatestDrop && (
                <span className="ml-1 inline-flex shrink-0 items-center gap-0.5 font-bold text-[#E68A1E]">
                  · LATEST <Lock className="inline h-3 w-3" strokeWidth={2.5} />
                </span>
              )}
            </p>
            <div className="mt-0.5 flex items-center gap-2.5 text-[11px] text-white/55">
              <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-white/70">
                <Play className="h-2.5 w-2.5 fill-current text-[#F5BE3F]" />
                {formatCompactCount(playCount)} plays
              </span>
              {isDownloaded && offlineInfo && (
                <span className="truncate font-bold tracking-wide text-[#F5BE3F]">
                  · DOWNLOADED
                </span>
              )}
            </div>
          </div>
        </button>

        {/* Right: Download status icon + 3 dots menu trigger */}
        <div className="flex shrink-0 items-center gap-1">
          {isDownloaded && (
            <span
              title="Downloaded offline"
              aria-label="Downloaded offline"
              className="flex h-8 w-8 items-center justify-center text-[#F5BE3F]"
            >
              <Download className="h-4 w-4" strokeWidth={2.4} />
            </span>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={`Options for ${song.title}`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* 3-Dots Action Sheet Modal */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Actions for ${song.title}`}
          onClick={() => setMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 gold-glow sm:rounded-2xl"
          >
            <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#00D4FF]/25 bg-black">
                {song.coverDataUrl ? (
                  <img src={song.coverDataUrl} alt={song.title} className="h-full w-full object-cover" />
                ) : (
                  <ElectricALogo compact className="h-full w-full" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-bold text-white">{song.title}</h3>
                <p className="flex items-center gap-1 truncate text-xs text-white/65">
                  <span className="truncate">{song.artist}</span>
                  {effectiveArtistVerified && <VerifiedBadge size="xs" />}
                  <span>· {formatCompactCount(playCount)} plays</span>
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onPlay(song);
                }}
                className="min-h-[46px] w-full rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
              >
                {isTrackPlaying ? 'PAUSE' : 'PLAY'}
              </button>

              {/* Red Electric LOVE button inside 3-dots menu */}
              <div className="flex min-h-[46px] w-full items-center justify-between rounded-xl border border-white/15 bg-black px-3 py-1">
                <span className="pl-1 text-xs font-bold tracking-wider text-white">
                  {isLoved ? 'LOVED · LIKED SONGS' : 'LOVE SONG'}
                </span>
                <LoveButton
                  isLoved={isLoved}
                  count={loveCount}
                  onToggle={() => onToggleLove(song)}
                  size="md"
                />
              </div>

              {onOpenComments && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenComments(song);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>COMMENTS</span>
                </button>
              )}

              <button
                type="button"
                disabled={isDownloading}
                onClick={() => {
                  setMenuOpen(false);
                  onDownload(song);
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                {isDownloading ? 'DOWNLOADING...' : isDownloaded ? 'DOWNLOADED (SAVE TO PHONE)' : 'DOWNLOAD'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onAttachFile(song);
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                {isLatestDrop ? 'ATTACH FILE (PROTECTED)' : 'ATTACH FILE'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenLyrics(song);
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                LYRICS
              </button>

              {song.link && (
                <a
                  href={song.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                >
                  OPEN LINK
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(song);
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                {isLatestDrop ? 'DELETE (PROTECTED)' : 'DELETE'}
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-white/70 hover:text-white"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
