import {
  Bell,
  Check,
  Clock,
  Crown,
  Eye,
  EyeOff,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {Song} from '../types/music';
import type {ComingSoonItem} from '../utils/monetizationStore';
import {AudiobookCover} from './AudiobookCover';

export const SAMPLE_RELEASED_AUDIOBOOKS: Song[] = [
  {
    id: 'sample-whispering-mind',
    title: 'The Whispering Mind',
    artist: 'Siba M.',
    author: 'Siba M.',
    link: '',
    pinned: false,
    mediaType: 'audiobook',
    category: 'Story',
    genre: 'Audiobook',
    isPremiumOnly: true,
    durationSec: 25 * 60,
    addedAt: 0,
    chapters: Array.from({length: 5}, (_, idx) => ({
      id: `wm-ch-${idx + 1}`,
      number: idx + 1,
      title: `Chapter ${idx + 1}`,
      durationSec: 300,
      audioUrl: '',
    })),
  },
  {
    id: 'sample-rise-conquer',
    title: 'Rise & Conquer',
    artist: 'Vusi K.',
    author: 'Vusi K.',
    link: '',
    pinned: false,
    mediaType: 'audiobook',
    category: 'Motivation',
    genre: 'Audiobook',
    isPremiumOnly: true,
    durationSec: 25 * 60,
    addedAt: 0,
    chapters: Array.from({length: 5}, (_, idx) => ({
      id: `rc-ch-${idx + 1}`,
      number: idx + 1,
      title: `Chapter ${idx + 1}`,
      durationSec: 300,
      audioUrl: '',
    })),
  },
];

function computeRemaining(targetMs: number, nowMs: number) {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSecs = Math.floor(diff / 1000);
  return {
    diff,
    days: Math.floor(totalSecs / 86400),
    hours: Math.floor((totalSecs % 86400) / 3600),
    mins: Math.floor((totalSecs % 3600) / 60),
    secs: totalSecs % 60,
  };
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function formatTotalDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const totalMins = Math.max(1, Math.round(sec / 60));
  if (totalMins < 60) return `${totalMins} min`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

interface UpcomingAudiobookCarouselProps {
  items: ComingSoonItem[];
  waitlistCounts: Record<string, number>;
  notifiedIds: Set<string>;
  autoSlide?: boolean;
  heading?: string;
  onOpenItem: (item: ComingSoonItem) => void;
  onToggleNotify: (item: ComingSoonItem) => void;
  onPreviewMissing: (item: ComingSoonItem) => void;
}

export function UpcomingAudiobookCarousel({
  items,
  notifiedIds,
  autoSlide = false,
  heading,
  onOpenItem,
  onToggleNotify,
  onPreviewMissing,
}: UpcomingAudiobookCarouselProps) {
  const list = items.slice(0, 5);
  const [activeIdx, setActiveIdx] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const safeIdx = list.length > 0 ? activeIdx % list.length : 0;
  const activeItem = list[safeIdx];

  // Isolated 1s countdown clock so App.tsx never re-renders
  useEffect(() => {
    if (list.length === 0) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [list.length]);

  // Auto-slide when enabled and multiple items exist
  useEffect(() => {
    if (!autoSlide || list.length <= 1 || previewingId) return;
    const id = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % list.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [autoSlide, list.length, previewingId]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  if (!activeItem) return null;

  const remaining = computeRemaining(activeItem.releaseAtMs, nowMs);
  const isNotified = notifiedIds.has(activeItem.id);
  const isPreviewPlaying = previewingId === activeItem.id;
  const isMakhedama =
    activeItem.id === 'makhedama-album' ||
    activeItem.title.trim().toUpperCase() === 'MAKHEDAMA';

  const handleTogglePreview = () => {
    if (!activeItem.previewAudioUrl) {
      onPreviewMissing(activeItem);
      return;
    }

    if (isPreviewPlaying && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPreviewingId(null);
      return;
    }

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    const audio = new Audio(activeItem.previewAudioUrl);
    previewAudioRef.current = audio;
    audio.onended = () => setPreviewingId(null);
    audio.onerror = () => {
      setPreviewingId(null);
      onPreviewMissing(activeItem);
    };
    void audio
      .play()
      .then(() => setPreviewingId(activeItem.id))
      .catch(() => {
        setPreviewingId(null);
        onPreviewMissing(activeItem);
      });
  };

  // Show exact 3-dot strip (first gold active, remaining grey small; extra dots inert when only 1-2 real items)
  const dotCount = Math.max(3, list.length);

  return (
    <section aria-label={heading || 'Upcoming Audiobooks'} className="space-y-2.5">
      {heading && (
        <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
          {heading}
        </h2>
      )}

      {/* Exact 390px phone compact card: rounded 16px, padding 14px, compact 180px height */}
      <div className="relative flex min-h-[172px] items-center overflow-hidden rounded-[16px] border border-[#6E572C]/75 bg-[radial-gradient(ellipse_at_24%_48%,rgba(128,96,36,0.28),rgba(44,34,15,0.93)_54%,rgba(22,19,13,0.98)_100%)] p-[14px] shadow-[0_6px_20px_rgba(0,0,0,0.55)]">
        <div className="flex w-full items-center gap-3.5">
          {/* Left: exact 82x122px black hardcover book */}
          <button
            type="button"
            onClick={() => onOpenItem(activeItem)}
            aria-label={`Open ${activeItem.title}`}
            className="shrink-0 transition active:scale-[0.98]"
          >
            <AudiobookCover
              title={activeItem.title}
              author={activeItem.artist}
              coverDataUrl={isMakhedama ? undefined : activeItem.coverDataUrl}
              isMakhedama={isMakhedama}
              isLocked={remaining.diff > 0}
              className="h-[122px] w-[82px]"
            />
          </button>

          {/* Right: small pills, 22px title, 14px gold author, 40px 1-line buttons */}
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
            <div className="flex flex-col items-start gap-1">
              <span className="inline-flex h-[19px] items-center gap-1 whitespace-nowrap rounded-full border border-[#7C6231] bg-[#1F190E]/70 px-2 text-[9px] font-semibold uppercase tracking-[0.05em] text-[#CFA959]">
                <Clock className="h-[9.5px] w-[9.5px] shrink-0" strokeWidth={2} />
                <span>{remaining.diff <= 0 ? 'OUT NOW' : 'COMING SOON'}</span>
              </span>

              <span
                aria-live="polite"
                className="font-numbers inline-flex h-[19px] items-center whitespace-nowrap rounded-full border border-[#4E432F]/75 bg-[#16130D]/90 px-2 text-[10px] font-semibold tracking-wide text-[#E6E0D3] tabular-nums"
              >
                {remaining.diff <= 0
                  ? 'AVAILABLE NOW'
                  : `${remaining.days}d:${pad2(remaining.hours)}h:${pad2(remaining.mins)}m`}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenItem(activeItem)}
              className="min-w-0 pt-0.5 text-left"
            >
              <h3 className="truncate text-[22px] font-bold uppercase leading-[1.08] tracking-[0.01em] text-white">
                {activeItem.title}
              </h3>
              <p className="truncate text-[14px] font-medium uppercase leading-tight tracking-[0.03em] text-[#BD9748]">
                {activeItem.artist}
              </p>
            </button>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleTogglePreview}
                className="inline-flex h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] bg-[#F4C430] px-3 text-[13px] font-bold leading-none text-black transition hover:bg-[#F7CF4F] active:scale-[0.97]"
              >
                {isPreviewPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 shrink-0 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                    <span>Preview</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleNotify(activeItem)}
                className={`inline-flex h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] border px-2.5 text-[13px] font-semibold leading-none transition active:scale-[0.97] ${
                  isNotified
                    ? 'border-[#E2B149] bg-[#2B2110] text-[#E2B149]'
                    : 'border-[#7D6330] bg-transparent text-[#D9B158] hover:bg-[#261E11]/60'
                }`}
              >
                {isNotified ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                    <span>Notified</span>
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>Notify Me</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3 dots centered: first active gold, others grey small */}
      <div className="flex items-center justify-center gap-1.5 pt-0.5">
        {Array.from({length: dotCount}, (_, idx) => {
          const isReal = idx < list.length;
          const isActive = idx === safeIdx;
          return isReal ? (
            <button
              key={list[idx].id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Show upcoming audiobook ${idx + 1}: ${list[idx].title}`}
              className={`h-[6px] w-[6px] rounded-full transition-colors ${
                isActive ? 'bg-[#F4C430]' : 'bg-white/25 hover:bg-white/40'
              }`}
            />
          ) : (
            <span
              key={`dot-${idx}`}
              aria-hidden="true"
              className="h-[5px] w-[5px] rounded-full bg-white/20"
            />
          );
        })}
      </div>
    </section>
  );
}

interface ReleasedAudiobooksGridProps {
  audiobooks: Song[];
  emptyLabel?: string;
  heading?: string;
  onPlayAudiobook: (item: Song) => void;
  canManageBook?: (book: Song) => boolean;
  onEditAudiobook?: (book: Song) => void;
  onToggleArchiveAudiobook?: (book: Song) => void;
  onRequestDeleteAudiobook?: (book: Song) => void;
}

export function ReleasedAudiobooksGrid({
  audiobooks,
  heading = 'Released Audiobooks',
  onPlayAudiobook,
  canManageBook,
  onEditAudiobook,
  onToggleArchiveAudiobook,
  onRequestDeleteAudiobook,
}: ReleasedAudiobooksGridProps) {
  const displayBooks = audiobooks.length > 0 ? audiobooks : SAMPLE_RELEASED_AUDIOBOOKS;
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = (event: MouseEvent) => {
      if (gridRef.current && !gridRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenuId]);

  return (
    <section aria-label={heading} className="mt-6 space-y-3">
      <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
        {heading}
      </h2>

      <div ref={gridRef} className="grid grid-cols-2 gap-3">
        {displayBooks.map((book) => {
          const chapterCount =
            book.chapters?.length || (book.title.toUpperCase() === 'MAKHEDAMA' ? 18 : 1);
          const totalTime = formatTotalDuration(book.durationSec);
          const isMakhedama =
            book.id === 'makhedama-album' ||
            book.title.trim().toUpperCase() === 'MAKHEDAMA';
          const metaLine = totalTime
            ? `${chapterCount} ${chapterCount === 1 ? 'Chapter' : 'Chapters'} • ${totalTime}`
            : `${chapterCount} ${chapterCount === 1 ? 'Chapter' : 'Chapters'}`;
          const coverUrl =
            !isMakhedama && typeof book.coverDataUrl === 'string' && book.coverDataUrl.trim()
              ? book.coverDataUrl.trim()
              : '';
          const showAdminMenu = Boolean(canManageBook?.(book));
          const isMenuOpen = openMenuId === book.id;

          return (
            <div
              key={book.id}
              className={`relative flex min-w-0 flex-col rounded-[18px] border bg-[#161618] p-2.5 transition hover:border-[#F4C430]/60 ${
                book.isArchived ? 'border-[#F4C430]/35 opacity-85' : 'border-[#2C2C2E]'
              }`}
            >
              {/* Circular gold Crown (Premium) badge in top-right corner of card container (not on book) */}
              {book.isPremiumOnly && (
                <span
                  aria-label="Premium audiobook"
                  className="pointer-events-none absolute top-4 right-4 z-10 flex h-[28px] w-[28px] items-center justify-center rounded-full bg-[#F4C430] text-black shadow-[0_2px_10px_rgba(244,196,48,0.5)]"
                >
                  <Crown className="h-[15px] w-[15px]" strokeWidth={2.3} />
                </span>
              )}

              {/* Admin-only subtle badge when archived/hidden */}
              {showAdminMenu && book.isArchived && (
                <span className="pointer-events-none absolute top-4 left-4 z-10 rounded-full border border-[#F4C430]/60 bg-black/80 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#F4C430]">
                  HIDDEN
                </span>
              )}

              {/* Dark gold/brown gradient book stage with empty gold space around centered 2:3 standing book */}
              <button
                type="button"
                onClick={() => onPlayAudiobook(book)}
                className="relative flex w-full items-center justify-center overflow-hidden rounded-[12px] bg-[radial-gradient(ellipse_at_50%_42%,rgba(128,96,36,0.38),rgba(48,37,15,0.92)_58%,rgba(22,18,11,0.98)_100%)] px-3 py-5 text-left active:scale-[0.98]"
              >
                {/* Centered physical standing book: ~62% width, 2:3 aspect ratio, shadow & spine effect */}
                <div className="relative w-[62%] aspect-[2/3] overflow-hidden rounded-[4px] bg-[#0F0F0D] shadow-[0_12px_26px_rgba(0,0,0,0.88),5px_4px_12px_rgba(0,0,0,0.62)]">
                  {coverUrl ? (
                    <>
                      <img
                        src={coverUrl}
                        alt={book.title}
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                      {/* Physical hardcover left spine shading & crease */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-[9px] bg-[linear-gradient(90deg,rgba(0,0,0,0.62)_0%,rgba(255,255,255,0.18)_38%,rgba(0,0,0,0.4)_78%,transparent_100%)]"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-[9px] w-px bg-black/55"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-[2px] bg-black/45"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[4px] ring-1 ring-inset ring-[#C8A252]/30"
                      />
                    </>
                  ) : (
                    <AudiobookCover
                      title={book.title}
                      author={book.author || book.artist}
                      isMakhedama={isMakhedama}
                      isLocked={false}
                      status="released"
                      topLabel="AUDIOBOOK"
                      className="h-full w-full rounded-[4px] shadow-none"
                    />
                  )}
                </div>
              </button>

              {/* Left-aligned Title bold white, Author gold, Chapters • min grey + admin 3-dot menu */}
              <div className="flex w-full min-w-0 items-start justify-between gap-1 px-1 pt-2.5 pb-1">
                <button
                  type="button"
                  onClick={() => onPlayAudiobook(book)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-[15px] font-bold leading-tight text-white">
                    {book.title}
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-medium leading-tight text-[#C8A86B]">
                    {book.author || book.artist}
                  </p>
                  <p className="mt-1 truncate text-[12px] font-normal leading-tight text-[#8E8E93]">
                    {metaLine}
                  </p>
                </button>

                {showAdminMenu && (
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      aria-label={`Manage ${book.title}`}
                      aria-expanded={isMenuOpen}
                      aria-haspopup="menu"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId((prev) => (prev === book.id ? null : book.id));
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#C8A86B] transition hover:bg-white/10 hover:text-[#F4C430] active:scale-95"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>

                    {isMenuOpen && (
                      <div
                        role="menu"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 bottom-8 z-40 w-44 overflow-hidden rounded-xl border border-[#F4C430]/40 bg-[#121214] py-1 shadow-[0_12px_32px_rgba(0,0,0,0.85)]"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEditAudiobook?.(book);
                          }}
                          className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-bold text-white transition hover:bg-white/10"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#F4C430]" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onToggleArchiveAudiobook?.(book);
                          }}
                          className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-bold text-white transition hover:bg-white/10"
                        >
                          {book.isArchived ? (
                            <>
                              <Eye className="h-3.5 w-3.5 text-[#F4C430]" />
                              <span>Unarchive / Show</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5 text-[#C8A86B]" />
                              <span>Archive / Hide</span>
                            </>
                          )}
                        </button>

                        <div className="my-1 border-t border-white/10" />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onRequestDeleteAudiobook?.(book);
                          }}
                          className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-bold text-[#FF4D5E] transition hover:bg-[#E11D48]/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete Permanently</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
