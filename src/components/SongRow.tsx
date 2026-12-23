import {
  Check,
  ChevronRight,
  Download,
  FileText,
  Flag,
  Heart,
  Link2,
  Loader2,
  MessageCircle,
  MoreVertical,
  Pause,
  Play,
  Rocket,
  Trash2,
  X,
} from 'lucide-react';
import {useRef, useState, type TouchEvent as ReactTouchEvent} from 'react';
import {formatCompactCount} from '../data/socialSeed';
import type {Song} from '../types/music';
import type {LikeAnimationOption, LikeColorOption} from '../types/studioStyle';
import {CoverArtwork} from './CoverArtwork';

interface SongRowProps {
  song: Song;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  isDownloading: boolean;
  isLoved: boolean;
  loveCount: number;
  playCount?: number;
  commentCount?: number;
  hasLyrics?: boolean;
  canDelete?: boolean;
  isBoosted?: boolean;
  isOwnSong?: boolean;
  artistVerified?: boolean;
  isLatestDrop?: boolean;
  likeColor?: LikeColorOption;
  likeAnimation?: LikeAnimationOption;
  nowMs?: number;
  offlineInfo?: {sizeBytes: number; fileName: string; savedAt: number};
  onPlay: (song: Song) => void;
  onToggleLove: (song: Song) => void;
  onDownload: (song: Song) => void;
  onOpenLyrics: (song: Song) => void;
  onOpenComments?: (song: Song) => void;
  onOpenBeat?: (song: Song) => void;
  onBoost?: (song: Song) => void;
  onShare?: (song: Song) => void;
  onReport?: (song: Song) => void;
  onDelete: (song: Song) => void;
}

export function SongRow({
  song,
  isActive,
  isPlaying,
  isDownloading,
  isLoved,
  loveCount,
  playCount = 0,
  commentCount,
  hasLyrics,
  canDelete,
  isBoosted = false,
  isOwnSong = false,
  isLatestDrop = false,
  offlineInfo,
  onPlay,
  onToggleLove,
  onDownload,
  onOpenLyrics,
  onOpenComments,
  onOpenBeat,
  onBoost,
  onShare,
  onReport,
  onDelete,
}: SongRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetDragY, setSheetDragY] = useState(0);
  const [draggingSheet, setDraggingSheet] = useState(false);
  const dragStartYRef = useRef<number | null>(null);

  const isTrackPlaying = isActive && isPlaying;
  const isDownloaded = Boolean(offlineInfo);
  const featuredText = (song.featuredArtists || '').trim();

  const lyricsAvailable =
    typeof hasLyrics === 'boolean'
      ? hasLyrics
      : Boolean(song.syncedLyrics && song.syncedLyrics.length > 0);

  const showDelete =
    typeof canDelete === 'boolean'
      ? canDelete
      : song.id.startsWith('user-') || song.id.startsWith('beat-');

  const closeMenu = () => {
    setMenuOpen(false);
    setSheetDragY(0);
    setDraggingSheet(false);
    dragStartYRef.current = null;
  };

  const handleSheetTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    dragStartYRef.current = e.touches[0].clientY;
    setDraggingSheet(true);
  };

  const handleSheetTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - dragStartYRef.current;
    if (dy > 0) {
      setSheetDragY(Math.min(260, dy));
    }
  };

  const handleSheetTouchEnd = () => {
    if (sheetDragY > 75) {
      closeMenu();
      return;
    }
    setSheetDragY(0);
    setDraggingSheet(false);
    dragStartYRef.current = null;
  };

  const handleShareOrOpenLink = () => {
    closeMenu();
    if (onShare) {
      onShare(song);
    } else if (song.link) {
      window.open(song.link, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <>
      {/* AUDIOMACK-STYLE CLEAN ROW: [Cover 60px rounded 8px] [Artist BOLD WHITE 16px / Title WHITE 15px / Feat. GREY 13px] [⋮] */}
      <div className="flex items-center gap-3.5 py-2 transition">
        <button
          type="button"
          onClick={() => onPlay(song)}
          className="flex min-w-0 flex-1 items-center gap-3.5 text-left active:opacity-80"
        >
          <CoverArtwork
            coverDataUrl={song.coverDataUrl}
            alt={song.title}
            className="h-[60px] w-[60px] shrink-0 rounded-[12px]"
          />

          <div className="min-w-0 flex-1 space-y-0.5">
            {/* Line 1: Artists BOLD WHITE 16px — NO badge, NO tick */}
            <p className="truncate text-[16px] font-bold leading-tight text-white">
              {song.artist}
            </p>
            {/* Line 2: Song Title LIGHT GREY 15px — NO numbers, NO LATEST */}
            <p
              className={`truncate text-[15px] font-normal leading-tight ${
                isActive ? 'text-[#FFC107]' : 'text-[#A1A1AA]'
              }`}
            >
              {song.title}
            </p>
            {/* Line 3: Feat. GREY 13px — ONLY shown if featured artists exist */}
            {featuredText && (
              <p className="truncate text-[13px] font-normal leading-tight text-[#8E8E93]">
                Feat. {featuredText}
              </p>
            )}
          </div>
        </button>

        {/* Right: 3-dots SibaMenu trigger ONLY */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label={`Open SibaMenu for ${song.title}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#9CA3AF] transition hover:bg-white/10 hover:text-white active:scale-95"
        >
          <MoreVertical className="h-5 w-5" />
        </button>
      </div>

      {/* PREMIUM SIBAMENU BOTTOM SHEET — Dark Glass Blur, Thin Gold Gradient Top Line Only, Clean Rows, NO Boxes */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-end justify-center bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`SibaMenu for ${song.title}`}
          onClick={closeMenu}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleSheetTouchStart}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            onTouchCancel={handleSheetTouchEnd}
            style={{
              transform: sheetDragY > 0 ? `translateY(${sheetDragY}px)` : undefined,
              transition: draggingSheet ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="animate-sheet-slide-up relative w-full max-w-lg overflow-hidden rounded-t-[24px] bg-[#0B0B0D]/95 pb-5 text-white shadow-[0_-18px_50px_rgba(0,0,0,0.92)] backdrop-blur-2xl"
          >
            {/* Thin GOLD gradient line on top ONLY */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#FFD700] to-transparent"
            />

            {/* Grey drag handle */}
            <div className="flex justify-center pb-1.5 pt-2.5">
              <div className="h-1 w-10 rounded-full bg-white/25" />
            </div>

            {/* Header: [Cover 48px rounded] + [Song Title] + [Artist · plays] + [X close] */}
            <div className="flex items-center gap-3 px-5 pb-3.5 pt-1">
              <CoverArtwork
                coverDataUrl={song.coverDataUrl}
                alt={song.title}
                className="h-12 w-12 shrink-0 rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[15px] font-extrabold leading-tight text-white">
                  {song.title}
                </h3>
                <p className="mt-0.5 truncate text-[12px] text-[#9CA3AF]">
                  {song.artist} · {formatCompactCount(playCount)} plays
                  {isBoosted && (
                    <span className="ml-1.5 font-bold text-[#FFC107]">· ✦ Boosted</span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close SibaMenu"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/75 transition hover:bg-white/15 hover:text-white active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Primary Action: ONLY Play/Pause is a GOLD pill button, black text */}
            <div className="px-5 pb-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onPlay(song);
                }}
                className="flex h-[46px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FFE066] via-[#FFD700] to-[#D49818] text-[14px] font-black text-black transition hover:brightness-105 active:scale-[0.98]"
              >
                {isTrackPlaying ? (
                  <>
                    <Pause className="h-4.5 w-4.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
                    <span>Play</span>
                  </>
                )}
              </button>
            </div>

            {/* Clean Rows — NO Boxes, NO gold outline per row */}
            <div className="mt-1 divide-y divide-white/[0.06] px-2">
              <button
                type="button"
                onClick={() => onToggleLove(song)}
                className="flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition hover:bg-white/[0.05] active:bg-white/[0.08]"
              >
                <Heart
                  className={`h-5 w-5 shrink-0 transition ${
                    isLoved ? 'fill-[#FFD700] text-[#FFD700]' : 'text-white/80'
                  }`}
                />
                <span
                  className={`flex-1 text-[14px] font-semibold ${
                    isLoved ? 'text-[#FFD700]' : 'text-white'
                  }`}
                >
                  {isLoved ? 'Loved Song' : 'Love Song'}
                </span>
                {loveCount > 0 && (
                  <span className="font-mono-tabular text-[12px] font-semibold text-[#8E8E93]">
                    {formatCompactCount(loveCount)}
                  </span>
                )}
                <ChevronRight className="h-4 w-4 text-white/30" />
              </button>

              {onOpenComments && (
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    onOpenComments(song);
                  }}
                  className="flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition hover:bg-white/[0.05] active:bg-white/[0.08]"
                >
                  <MessageCircle className="h-5 w-5 shrink-0 text-white/80" />
                  <span className="flex-1 text-[14px] font-semibold text-white">Comments</span>
                  {typeof commentCount === 'number' && (
                    <span className="font-mono-tabular text-[12px] font-semibold text-[#8E8E93]">
                      {formatCompactCount(commentCount)}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-white/30" />
                </button>
              )}

              <button
                type="button"
                disabled={isDownloading}
                onClick={() => {
                  closeMenu();
                  onDownload(song);
                }}
                className="flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition hover:bg-white/[0.05] active:bg-white/[0.08] disabled:opacity-60"
              >
                {isDownloading ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#FFD700]" />
                ) : isDownloaded ? (
                  <Check className="h-5 w-5 shrink-0 stroke-[2.6] text-[#FFD700]" />
                ) : (
                  <Download className="h-5 w-5 shrink-0 text-white/80" />
                )}
                <span
                  className={`flex-1 text-[14px] font-semibold ${
                    isDownloaded ? 'text-[#FFD700]' : 'text-white'
                  }`}
                >
                  {isDownloading ? 'Downloading...' : isDownloaded ? 'Downloaded' : 'Download'}
                </span>
                <ChevronRight className="h-4 w-4 text-white/30" />
              </button>

              {song.kind === 'beat' && onOpenBeat && (
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    onOpenBeat(song);
                  }}
                  className="flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition hover:bg-white/[0.05] active:bg-white/[0.08]"
                >
                  <Play className="h-5 w-5 shrink-0 text-white/85" />
                  <span className="flex-1 text-[14px] font-semibold text-white">
                    I Want This Beat
                  </span>
                  <ChevronRight className="h-4 w-4 text-white/30" />
                </button>
              )}

              <button
                type="button"
                disabled={!lyricsAvailable}
                onClick={() => {
                  if (!lyricsAvailable) return;
                  closeMenu();
                  onOpenLyrics(song);
                }}
                className={`flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition ${
                  lyricsAvailable
                    ? 'hover:bg-white/[0.05] active:bg-white/[0.08]'
                    : 'cursor-not-allowed opacity-45'
                }`}
              >
                <FileText className="h-5 w-5 shrink-0 text-white/80" />
                <span className="flex-1 text-[14px] font-semibold text-white">
                  {lyricsAvailable ? 'Lyrics' : 'No Lyrics'}
                </span>
                {lyricsAvailable && <ChevronRight className="h-4 w-4 text-white/30" />}
              </button>

              {(song.link || onShare) && (
                <button
                  type="button"
                  onClick={handleShareOrOpenLink}
                  className="flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition hover:bg-white/[0.05] active:bg-white/[0.08]"
                >
                  <Link2 className="h-5 w-5 shrink-0 text-white/80" />
                  <span className="flex-1 text-[14px] font-semibold text-white">
                    Open Link / Share
                  </span>
                  <ChevronRight className="h-4 w-4 text-white/30" />
                </button>
              )}

              {(isOwnSong || showDelete) && onBoost && (
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    onBoost(song);
                  }}
                  className="flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition hover:bg-[#FFC107]/10 active:bg-[#FFC107]/15"
                >
                  <Rocket className="h-5 w-5 shrink-0 text-[#FFC107]" />
                  <span className="flex-1 text-[14px] font-bold text-[#FFC107]">
                    {isBoosted ? 'Boosted (Extend)' : 'Boost Song'}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#FFC107]/60" />
                </button>
              )}

              {showDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    onDelete(song);
                  }}
                  className="flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition hover:bg-[#EF4444]/10 active:bg-[#EF4444]/15"
                >
                  <Trash2 className="h-5 w-5 shrink-0 text-[#F87171]" />
                  <span className="flex-1 text-[14px] font-semibold text-[#F87171]">
                    {isLatestDrop ? 'Delete (Protected)' : 'Delete'}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#F87171]/40" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    onReport?.(song);
                  }}
                  className="flex h-[50px] w-full items-center gap-3.5 rounded-xl px-3.5 text-left transition hover:bg-white/[0.05] active:bg-white/[0.08]"
                >
                  <Flag className="h-5 w-5 shrink-0 text-white/75" />
                  <span className="flex-1 text-[14px] font-semibold text-white/85">Report</span>
                  <ChevronRight className="h-4 w-4 text-white/30" />
                </button>
              )}
            </div>

            <div className="mt-2 px-5 pt-1 text-center">
              <button
                type="button"
                onClick={closeMenu}
                className="py-2 text-[14px] font-semibold text-[#8E8E93] transition hover:text-white active:scale-95"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
