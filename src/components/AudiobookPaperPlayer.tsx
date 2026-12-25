import {
  ArrowLeft,
  Bell,
  Bookmark,
  Check,
  Clock,
  List,
  Lock,
  Moon,
  MoreVertical,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Share2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import type {AudiobookChapter, Song, SyncedLyricLine} from '../types/music';

const BOOKMARKS_KEY = 'sibatune_audiobook_bookmarks_v1';
const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;
const SLEEP_OPTIONS_MIN = [0, 5, 15, 30, 60] as const;

interface BookmarkEntry {
  chapterIndex: number;
  timeSec: number;
  savedAt: number;
}

function loadBookmark(bookId: string): BookmarkEntry | null {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, BookmarkEntry>;
    return all?.[bookId] ?? null;
  } catch {
    return null;
  }
}

function saveBookmark(bookId: string, entry: BookmarkEntry | null): void {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, BookmarkEntry>) : {};
    if (entry) {
      all[bookId] = entry;
    } else {
      delete all[bookId];
    }
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatRemaining(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSecs = Math.floor(diff / 1000);
  const d = Math.floor(totalSecs / 86400);
  const h = Math.floor((totalSecs % 86400) / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  return `${d}d : ${String(h).padStart(2, '0')}h : ${String(m).padStart(2, '0')}m : ${String(s).padStart(2, '0')}s`;
}

interface TimedWord {
  word: string;
  startSec: number;
  endSec: number;
}

function buildTimedWords(
  syncedLyrics: SyncedLyricLine[] | undefined,
  rawText: string,
  durationSec: number,
): TimedWord[] {
  // 1. Prefer exact uploaded word-level timestamps when available
  if (Array.isArray(syncedLyrics) && syncedLyrics.length > 0) {
    const result: TimedWord[] = [];
    for (const line of syncedLyrics) {
      if (Array.isArray(line.words) && line.words.length > 0) {
        line.words.forEach((w, idx) => {
          const next = line.words![idx + 1];
          result.push({
            word: w.word,
            startSec: w.timeSec,
            endSec: next ? next.timeSec : line.endSec || w.timeSec + 0.5,
          });
        });
      } else {
        const tokens = line.text.trim().split(/\s+/).filter(Boolean);
        if (tokens.length === 0) continue;
        const span = Math.max(0.4, (line.endSec || line.timeSec + 2.5) - line.timeSec);
        const step = span / tokens.length;
        tokens.forEach((tok, idx) => {
          result.push({
            word: tok,
            startSec: line.timeSec + idx * step,
            endSec: line.timeSec + (idx + 1) * step,
          });
        });
      }
    }
    if (result.length > 0) return result;
  }

  // 2. Otherwise map real uploaded transcript/description words evenly across real duration
  const cleaned = rawText.trim();
  if (!cleaned) return [];
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const safeDur = durationSec > 0 ? durationSec : Math.max(30, tokens.length * 0.45);
  const step = safeDur / tokens.length;
  return tokens.map((word, idx) => ({
    word,
    startSec: idx * step,
    endSec: (idx + 1) * step,
  }));
}

interface AudiobookPaperPlayerProps {
  book: Song;
  isNotified?: boolean;
  waitingCount?: number;
  onBack: () => void;
  onToggleNotify?: (book: Song) => void;
  onNotice?: (message: string) => void;
}

export function AudiobookPaperPlayer({
  book,
  isNotified = false,
  onBack,
  onToggleNotify,
  onNotice,
}: AudiobookPaperPlayerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isExplicitlyReleased =
    ((book as Song & {status?: string}).status || '').trim().toLowerCase() === 'released';
  const isUpcoming =
    !isExplicitlyReleased && Boolean(book.releaseAtMs && book.releaseAtMs > nowMs);

  const chapters: AudiobookChapter[] = useMemo(() => {
    if (Array.isArray(book.chapters) && book.chapters.length > 0) {
      return book.chapters;
    }
    return [
      {
        id: `${book.id}-ch-1`,
        number: 1,
        title: book.title,
        audioUrl: book.link || '',
        durationSec: book.durationSec,
      },
    ];
  }, [book.chapters, book.durationSec, book.id, book.link, book.title]);

  const initialBookmark = useMemo(() => loadBookmark(book.id), [book.id]);
  const [chapterIndex, setChapterIndex] = useState(() =>
    initialBookmark && initialBookmark.chapterIndex < chapters.length
      ? initialBookmark.chapterIndex
      : 0,
  );
  const [bookmark, setBookmark] = useState<BookmarkEntry | null>(initialBookmark);

  const activeChapter = chapters[chapterIndex] ?? chapters[0];
  const activeAudioSrc = isUpcoming
    ? (book.previewAudioUrl || '').trim()
    : (activeChapter?.audioUrl || book.link || book.previewAudioUrl || '').trim();
  const hasPreviewAudio = isUpcoming ? Boolean(activeAudioSrc) : Boolean(activeAudioSrc);
  const controlsDisabled = isUpcoming && !hasPreviewAudio;

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(() =>
    initialBookmark && initialBookmark.chapterIndex === chapterIndex
      ? initialBookmark.timeSec
      : 0,
  );
  const [duration, setDuration] = useState<number>(
    activeChapter?.durationSec || book.durationSec || 0,
  );
  const [speedIdx, setSpeedIdx] = useState(1); // 1.0x
  const [sleepIdx, setSleepIdx] = useState(0); // Off
  const [sleepEndsAtMs, setSleepEndsAtMs] = useState<number | null>(null);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const paperScrollRef = useRef<HTMLDivElement | null>(null);
  const activeWordRef = useRef<HTMLSpanElement | null>(null);
  const lastScrolledWordIdxRef = useRef<number>(-1);

  const playbackRate = SPEED_OPTIONS[speedIdx];
  const sleepMinutes = SLEEP_OPTIONS_MIN[sleepIdx];
  const authorName = (book.author || book.artist || '').trim();
  const realUploadedCover = (book.coverDataUrl || '').trim();

  // Real transcript text ONLY — never invent fake chapter stories
  const paperText = useMemo(() => {
    const t = (book.lyrics || book.description || '').trim();
    return t;
  }, [book.description, book.lyrics]);

  const timedWords = useMemo(
    () => buildTimedWords(book.syncedLyrics, paperText, duration),
    [book.syncedLyrics, duration, paperText],
  );

  // Active word index synced precisely to currentTime
  const activeWordIdx = useMemo(() => {
    if (timedWords.length === 0) return -1;
    for (let i = timedWords.length - 1; i >= 0; i--) {
      if (currentTime >= timedWords[i].startSec) {
        return i;
      }
    }
    return currentTime > 0 ? 0 : -1;
  }, [currentTime, timedWords]);

  // Estimate Page X of Y strictly from text length (~95 words per printed page) & active word
  const WORDS_PER_PAGE = 95;
  const totalPages = Math.max(1, Math.ceil(Math.max(1, timedWords.length) / WORDS_PER_PAGE));
  const currentPage = useMemo(() => {
    if (timedWords.length === 0) {
      if (duration > 0) {
        return Math.min(totalPages, Math.max(1, Math.floor((currentTime / duration) * totalPages) + 1));
      }
      return 1;
    }
    const idx = Math.max(0, activeWordIdx);
    return Math.min(totalPages, Math.floor(idx / WORDS_PER_PAGE) + 1);
  }, [activeWordIdx, currentTime, duration, timedWords.length, totalPages]);

  // Lock document scroll while full-screen paper player is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Live countdown tick for Upcoming books & Sleep Timer
  useEffect(() => {
    if (!isUpcoming && !sleepEndsAtMs) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (sleepEndsAtMs && now >= sleepEndsAtMs) {
        if (audioRef.current) {
          audioRef.current.pause();
        }
        setIsPlaying(false);
        setSleepEndsAtMs(null);
        setSleepIdx(0);
        onNotice?.('Sleep timer finished — playback paused.');
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isUpcoming, onNotice, sleepEndsAtMs]);

  // Sync HTMLAudioElement source & playbackRate
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setIsPlaying(false);
    setDuration(activeChapter?.durationSec || book.durationSec || 0);
    if (!activeAudioSrc) {
      audio.removeAttribute('src');
      audio.load();
      return;
    }
    audio.src = activeAudioSrc;
    audio.load();
  }, [activeAudioSrc, activeChapter?.durationSec, book.durationSec]);

  // Auto-scroll highlighted word smoothly while playing (pause freezes)
  useEffect(() => {
    if (!isPlaying || activeWordIdx < 0) return;
    if (lastScrolledWordIdxRef.current === activeWordIdx) return;
    lastScrolledWordIdxRef.current = activeWordIdx;

    const el = activeWordRef.current;
    const container = paperScrollRef.current;
    if (!el || !container) return;

    const elTop = el.offsetTop;
    const targetTop = elTop - container.clientHeight * 0.42;
    if (Math.abs(container.scrollTop - targetTop) > 24) {
      container.scrollTo({top: Math.max(0, targetTop), behavior: 'smooth'});
    }
  }, [activeWordIdx, isPlaying]);

  const handleTogglePlay = () => {
    if (controlsDisabled) {
      onNotice?.('No preview yet.');
      return;
    }
    const audio = audioRef.current;
    if (!activeAudioSrc || !audio) {
      if (isUpcoming) {
        onNotice?.('No preview yet.');
      } else {
        onNotice?.(`No audio uploaded for Chapter ${activeChapter?.number || 1} yet.`);
      }
      return;
    }

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.playbackRate = playbackRate;
      void audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
          onNotice?.(`Could not play audio for ${book.title}.`);
        });
    }
  };

  const handleSeek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(duration || 0, nextSec));
    setCurrentTime(clamped);
    if (audioRef.current && activeAudioSrc) {
      try {
        audioRef.current.currentTime = clamped;
      } catch {
        // ignore seek before metadata
      }
    }
    lastScrolledWordIdxRef.current = -1;
  };

  const handleSkip = (deltaSec: number) => {
    handleSeek(currentTime + deltaSec);
  };

  const handleToggleBookmark = () => {
    const isSame =
      bookmark &&
      bookmark.chapterIndex === chapterIndex &&
      Math.abs(bookmark.timeSec - currentTime) < 3;
    if (isSame) {
      saveBookmark(book.id, null);
      setBookmark(null);
      onNotice?.('Bookmark removed.');
      return;
    }
    const next: BookmarkEntry = {
      chapterIndex,
      timeSec: Math.floor(currentTime),
      savedAt: Date.now(),
    };
    saveBookmark(book.id, next);
    setBookmark(next);
    onNotice?.(`Bookmarked Chapter ${activeChapter.number} at ${formatClock(currentTime)}.`);
  };

  const handleCycleSpeed = () => {
    setSpeedIdx((prev) => (prev + 1) % SPEED_OPTIONS.length);
  };

  const handleCycleSleep = () => {
    const nextIdx = (sleepIdx + 1) % SLEEP_OPTIONS_MIN.length;
    setSleepIdx(nextIdx);
    const mins = SLEEP_OPTIONS_MIN[nextIdx];
    if (mins === 0) {
      setSleepEndsAtMs(null);
      onNotice?.('Sleep timer turned off.');
    } else {
      setSleepEndsAtMs(Date.now() + mins * 60 * 1000);
      onNotice?.(`Sleep timer set for ${mins} min.`);
    }
  };

  const handleSelectChapter = (idx: number) => {
    const ch = chapters[idx];
    if (!ch) return;
    if (isUpcoming) {
      onNotice?.(`Chapter ${ch.number} is locked until ${book.title} releases.`);
      return;
    }
    setChapterIndex(idx);
    setCurrentTime(0);
    setChaptersOpen(false);
    lastScrolledWordIdxRef.current = -1;
  };

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const textSizeClass =
    fontScale === 'sm'
      ? 'text-[15px] leading-[1.78]'
      : fontScale === 'lg'
        ? 'text-[19px] leading-[1.76]'
        : 'text-[17px] leading-[1.8]';

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${book.title} Audiobook Player`}
      className="fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col overflow-hidden bg-black text-white"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
          }
          if (
            bookmark &&
            bookmark.chapterIndex === chapterIndex &&
            bookmark.timeSec > 0 &&
            currentTime === bookmark.timeSec
          ) {
            try {
              el.currentTime = bookmark.timeSec;
            } catch {
              // ignore
            }
          }
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onEnded={() => {
          if (!isUpcoming && chapterIndex < chapters.length - 1) {
            setChapterIndex((i) => i + 1);
            setCurrentTime(0);
          } else {
            setIsPlaying(false);
          }
        }}
      />

      {/* TOP BAR: Back arrow, Title, Chapter, Bookmark, Menu — NO duplicate small header cover */}
      <header className="flex shrink-0 items-center justify-between gap-2 px-4 pb-2 pt-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Home"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#F4E6C8] transition hover:bg-white/10 active:scale-95"
        >
          <ArrowLeft className="h-[22px] w-[22px]" strokeWidth={2.1} />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-[15px] font-bold tracking-tight text-[#FAF3E3]">
            {book.title}
          </p>
          <p className="truncate text-[12px] font-medium text-[#C8A86B]">
            {isUpcoming
              ? 'Coming Soon • Preview'
              : `Chapter ${activeChapter.number}${activeChapter.title && activeChapter.title !== book.title ? ` • ${activeChapter.title}` : ''}`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleToggleBookmark}
            aria-label={bookmark ? 'Remove bookmark' : 'Bookmark position'}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-white/10 active:scale-95 ${
              bookmark && bookmark.chapterIndex === chapterIndex
                ? 'text-[#F1D9A0]'
                : 'text-[#C8A86B]'
            }`}
          >
            <Bookmark
              className="h-[19px] w-[19px]"
              strokeWidth={2}
              fill={bookmark && bookmark.chapterIndex === chapterIndex ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Reader Menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#E8D7B3] transition hover:bg-white/10 active:scale-95"
          >
            <MoreVertical className="h-[20px] w-[20px]" strokeWidth={2} />
          </button>
        </div>
      </header>

      {/* PAPER CARD SECTION — Clean light cream parchment (#F6E8C8 -> #E3CB9E), 56x56 square cover inside top-right */}
      <div className="relative mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col px-4 pb-3 pt-2">
        <div className="relative flex min-h-0 flex-1 flex-col rounded-[20px] border border-[#C8A86B]/55 bg-[radial-gradient(ellipse_at_50%_45%,#F6E8C8_0%,#EFE0BC_58%,#E3CB9E_100%)] text-[#2E2113] shadow-[inset_0_0_32px_rgba(166,124,61,0.16),0_16px_42px_rgba(0,0,0,0.62)]">
          {/* Top Paper Header with 56x56 square book cover thumbnail inside top-right margin (never covers chapter text) */}
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-4 pb-2">
            <div className="min-w-0 flex-1 pt-1.5">
              <p className="truncate text-[10px] font-bold uppercase tracking-[0.16em] text-[#6E512B]">
                {book.title} • {isUpcoming ? 'PREVIEW' : `CHAPTER ${activeChapter.number}`}
              </p>
              <div className="mt-2.5 flex items-center gap-2.5">
                <span className="h-[1px] flex-1 bg-[#8C6B38]/35" />
                {/* Tiny feather quill icon only */}
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 shrink-0 text-[#7A592C]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
                  <line x1="16" y1="8" x2="2" y2="22" />
                  <line x1="17.5" y1="15" x2="9" y2="15" />
                </svg>
                <span className="h-[1px] flex-1 bg-[#8C6B38]/35" />
              </div>
            </div>

            {/* Small 56x56 square book cover thumbnail inside beige page on every chapter */}
            <div className="relative h-[56px] w-[56px] shrink-0 overflow-hidden rounded-[8px] border-[1.5px] border-[#C9A45C] bg-[#14110D] shadow-[0_4px_12px_rgba(46,33,19,0.28)]">
              {realUploadedCover ? (
                <img
                  src={realUploadedCover}
                  alt={book.title}
                  draggable={false}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div
                  aria-label={`${book.title} cover placeholder`}
                  className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1C1A16] via-[#0F0E0C] to-[#17130C]"
                >
                  {/* Subtle mini book spine */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-[5px] border-r border-[#C9A45C]/35 bg-black/55"
                  />
                  {/* Thin gold inner frame */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[3px] rounded-[4px] border border-[#C9A45C]/55"
                  />
                  <span
                    style={{fontFamily: "'Lora', Georgia, serif"}}
                    className="pl-[3px] text-[22px] font-bold leading-none text-[#E2B963]"
                  >
                    {(book.title.trim().charAt(0) || 'A').toUpperCase()}
                  </span>
                  {isUpcoming && (
                    <Lock
                      aria-hidden="true"
                      className="absolute right-[5px] bottom-[4px] h-[10px] w-[10px] text-[#E2B963]"
                      strokeWidth={2.4}
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Scrollable Serif Text Area: flex-1 min-h-0 overflow-y-auto with 24px bottom padding */}
          <div
            ref={paperScrollRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[24px] pt-2 [scrollbar-width:thin] [scrollbar-color:#B59457_transparent]"
          >
            {/* Coming Soon countdown box: clean left label RELEASES IN over one-line bold timer */}
            {isUpcoming && book.releaseAtMs && (
              <div className="mb-3 rounded-[12px] border border-[#9E7B42]/40 bg-[#3B2B18]/8 px-3 py-2">
                <div className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.14em] text-[#6E512B]">
                  <Clock className="h-3 w-3 shrink-0" />
                  <span>Releases In</span>
                </div>
                <p className="mt-0.5 whitespace-nowrap font-mono text-[13px] font-bold tabular-nums tracking-tight text-[#2E2113] sm:text-[14px]">
                  {formatRemaining(book.releaseAtMs, nowMs)}
                </p>
              </div>
            )}

            {timedWords.length > 0 ? (
              <p
                style={{fontFamily: "'Lora', Georgia, 'Times New Roman', serif"}}
                className={`select-text break-words ${textSizeClass}`}
              >
                {timedWords.map((tw, idx) => {
                  const isActive = idx === activeWordIdx;
                  const isPast = activeWordIdx >= 0 && idx < activeWordIdx;
                  return (
                    <span
                      key={`${tw.word}-${idx}`}
                      ref={isActive ? activeWordRef : undefined}
                      onClick={() => {
                        if (!controlsDisabled) handleSeek(tw.startSec);
                      }}
                      className={`transition-colors duration-150 ${
                        controlsDisabled ? 'cursor-default' : 'cursor-pointer'
                      } ${
                        isActive
                          ? 'rounded-[4px] bg-[#F1D9A0] px-[3px] font-bold text-[#140D05] shadow-[0_1px_5px_rgba(166,124,61,0.45)]'
                          : isPast
                            ? 'text-[#2E2113]'
                            : 'text-[#2E2113]/45'
                      }`}
                    >
                      {tw.word}{' '}
                    </span>
                  );
                })}
              </p>
            ) : (
              <div
                style={{fontFamily: "'Lora', Georgia, 'Times New Roman', serif"}}
                className="space-y-2 text-[15.5px] leading-[1.6] text-[#3B2B18]"
              >
                {isUpcoming ? (
                  hasPreviewAudio ? (
                    <>
                      <p className="font-semibold text-[#2E2113]">
                        {book.title} by {authorName || 'Author'} — Voice Preview
                      </p>
                      <p className="text-[#4F3B24]/85">
                        Tap Play below to listen to the uploaded preview while chapters stay locked until release day.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-[#2E2113]">No preview yet</p>
                      <p className="text-[#4F3B24]/85">
                        {book.title} by {authorName || 'Author'} is coming soon. Chapters stay locked until release day — tap Notify below to get alerted when it drops.
                      </p>
                    </>
                  )
                ) : (
                  <p className="text-[#4F3B24]/85">
                    No transcript has been uploaded for this chapter yet. Press Play below to listen directly.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Bottom Paper Footer: fixed below scrollable text, never overlaps */}
          <div className="flex shrink-0 items-center justify-between gap-2 rounded-b-[20px] border-t border-[#8C6B38]/25 bg-[#E6D0A3]/65 px-5 py-3 text-[11px] text-[#5B4326]">
            <span
              style={{fontFamily: "'Lora', Georgia, serif"}}
              className="truncate italic"
            >
              by {authorName || 'Unknown'}
            </span>
            <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-[#5B4326]">
              {formatClock(currentTime)} / {formatClock(duration)} &nbsp;•&nbsp; Page {currentPage} of {totalPages}
            </span>
          </div>
        </div>
      </div>

      {/* BOTTOM AUDIO CONTROLS — Premium Champagne Bronze Metallic Palette */}
      <footer className="mx-auto w-full max-w-md shrink-0 space-y-2.5 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-1.5">
        {/* Progress bar: thin dark track, bronze gradient fill, bold white 02:14 / 25:00 */}
        <div className="space-y-1.5">
          <div className="relative flex h-5 items-center">
            <div className="relative h-[4px] w-full overflow-hidden rounded-full bg-[#2E251A]">
              <div
                className={`h-full rounded-full ${
                  controlsDisabled
                    ? 'bg-[#6F5A38]/40'
                    : 'bg-gradient-to-r from-[#A67C3D] via-[#D8B572] to-[#F1D9A0]'
                }`}
                style={{width: `${controlsDisabled ? 0 : progressPct}%`}}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              disabled={controlsDisabled}
              value={controlsDisabled ? 0 : Math.min(currentTime, duration || 1)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Seek audiobook position"
              className={`absolute inset-0 h-full w-full opacity-0 ${
                controlsDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                controlsDisabled
                  ? 'border-[#6F5A38]/55 bg-[#2A2218]'
                  : 'border-[#FFF3D6] bg-gradient-to-b from-[#F1D9A0] to-[#A67C3D] shadow-[0_0_8px_rgba(241,217,160,0.6)]'
              }`}
              style={{left: `${controlsDisabled ? 0 : progressPct}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-[12px] font-bold tabular-nums text-white">
            <span className={controlsDisabled ? 'text-white/45' : 'text-white'}>
              {controlsDisabled ? '00:00' : formatClock(currentTime)}
            </span>
            <span className={controlsDisabled ? 'text-white/45' : 'text-white'}>
              {controlsDisabled ? 'No preview yet' : formatClock(duration)}
            </span>
          </div>
        </div>

        {/* Transport row: -15 dark circle + metallic champagne bronze Play/Pause + +15 dark circle */}
        <div className="flex items-center justify-center gap-7">
          <button
            type="button"
            disabled={controlsDisabled}
            onClick={() => handleSkip(-15)}
            aria-label="Rewind 15 seconds"
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border bg-[#15110C] transition ${
              controlsDisabled
                ? 'cursor-not-allowed border-[#A67C3D]/25 text-[#F5E9CE]/30'
                : 'border-[#A67C3D]/70 text-[#F5E9CE] hover:border-[#F1D9A0] active:scale-95'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span className="mt-[1px] text-[9.5px] font-bold leading-none">-15</span>
          </button>

          <button
            type="button"
            disabled={controlsDisabled}
            onClick={handleTogglePlay}
            aria-label={
              controlsDisabled
                ? 'No preview yet'
                : isPlaying
                  ? 'Pause audiobook'
                  : isUpcoming
                    ? 'Play preview'
                    : 'Play audiobook'
            }
            className={`flex h-[64px] w-[64px] items-center justify-center rounded-full transition ${
              controlsDisabled
                ? 'cursor-not-allowed border border-[#A67C3D]/35 bg-[#1E1811] text-[#C8A86B]/55'
                : 'bg-gradient-to-b from-[#F1D9A0] via-[#D2AC67] to-[#A67C3D] text-[#23170A] ring-2 ring-[#F8EAD0]/65 shadow-[0_0_26px_rgba(241,217,160,0.36)] hover:brightness-105 active:scale-95'
            }`}
          >
            {controlsDisabled ? (
              <Lock className="h-6 w-6" strokeWidth={2.2} />
            ) : isPlaying ? (
              <Pause className="h-7 w-7 fill-current" strokeWidth={2.2} />
            ) : (
              <Play className="h-7 w-7 translate-x-[2px] fill-current" strokeWidth={2.2} />
            )}
          </button>

          <button
            type="button"
            disabled={controlsDisabled}
            onClick={() => handleSkip(15)}
            aria-label="Forward 15 seconds"
            className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border bg-[#15110C] transition ${
              controlsDisabled
                ? 'cursor-not-allowed border-[#A67C3D]/25 text-[#F5E9CE]/30'
                : 'border-[#A67C3D]/70 text-[#F5E9CE] hover:border-[#F1D9A0] active:scale-95'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span className="mt-[1px] text-[9.5px] font-bold leading-none">+15</span>
          </button>
        </div>

        {/* Bottom Action Pills: Speed 1.0x | Chapters | Sleep Moon (+ Notify Me if Upcoming) */}
        <div className="flex items-center justify-center gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={handleCycleSpeed}
            aria-label="Playback speed"
            className="inline-flex h-[36px] items-center justify-center rounded-full border border-[#A67C3D]/60 bg-[#17120D] px-4 text-[12.5px] font-bold text-[#F3E5C5] transition hover:border-[#F1D9A0] active:scale-95"
          >
            {playbackRate.toFixed(playbackRate % 1 === 0 ? 1 : 2)}x
          </button>

          <button
            type="button"
            onClick={() => setChaptersOpen(true)}
            className="inline-flex h-[36px] items-center justify-center gap-1.5 rounded-full border border-[#A67C3D]/60 bg-[#17120D] px-4 text-[12.5px] font-semibold text-[#F3E5C5] transition hover:border-[#F1D9A0] active:scale-95"
          >
            <List className="h-3.5 w-3.5 text-[#D8B572]" strokeWidth={2.2} />
            <span>Chapters</span>
          </button>

          <button
            type="button"
            onClick={handleCycleSleep}
            aria-label="Sleep timer"
            className={`inline-flex h-[36px] items-center justify-center gap-1.5 rounded-full border px-4 text-[12.5px] font-semibold transition active:scale-95 ${
              sleepMinutes > 0
                ? 'border-[#F1D9A0] bg-[#2D2212] text-[#F1D9A0]'
                : 'border-[#A67C3D]/60 bg-[#17120D] text-[#F3E5C5] hover:border-[#F1D9A0]'
            }`}
          >
            <Moon className="h-3.5 w-3.5 text-[#D8B572]" strokeWidth={2.1} />
            <span>{sleepMinutes > 0 ? `${sleepMinutes}m` : 'Sleep'}</span>
          </button>

          {isUpcoming && onToggleNotify && (
            <button
              type="button"
              onClick={() => onToggleNotify(book)}
              className={`inline-flex h-[36px] items-center justify-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-bold transition active:scale-95 ${
                isNotified
                  ? 'border-[#F1D9A0] bg-[#2D2212] text-[#F1D9A0]'
                  : 'border-[#C9A45C] bg-[#1D160C] text-[#F1D9A0]'
              }`}
            >
              {isNotified ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                  <span>Notified</span>
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5" strokeWidth={2.1} />
                  <span>Notify</span>
                </>
              )}
            </button>
          )}
        </div>
      </footer>

      {/* IN-PLAYER CHAPTERS BOTTOM SHEET */}
      {chaptersOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end bg-black/70 backdrop-blur-xs"
          onClick={() => setChaptersOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto flex max-h-[68vh] w-full max-w-md flex-col rounded-t-[24px] border-t border-[#A67C3D]/65 bg-[#120E0A] p-4 shadow-[0_-16px_48px_rgba(0,0,0,0.85)]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-[17px] font-bold text-[#FAF3E3]">Chapters</h3>
                <p className="text-[12px] text-[#C8A86B]">
                  {book.title} • {chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChaptersOpen(false)}
                aria-label="Close chapters"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 overflow-y-auto pb-4">
              {chapters.map((ch, idx) => {
                const isCurrent = idx === chapterIndex && !isUpcoming;
                const isLocked = isUpcoming;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectChapter(idx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-[14px] border px-3.5 py-3 text-left transition active:scale-[0.99] ${
                      isCurrent
                        ? 'border-[#F1D9A0]/80 bg-[#2A2013]'
                        : 'border-white/10 bg-[#19140F] hover:border-[#A67C3D]/55'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          isCurrent
                            ? 'bg-gradient-to-b from-[#F1D9A0] to-[#A67C3D] text-[#23170A]'
                            : 'border border-[#A67C3D]/55 text-[#D8B572]'
                        }`}
                      >
                        {ch.number}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#FAF3E3]">
                          {ch.title}
                        </p>
                        {ch.durationSec ? (
                          <p className="text-[11px] text-[#B8A889]">
                            {formatClock(ch.durationSec)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {isLocked ? (
                      <Lock className="h-4 w-4 shrink-0 text-[#C8A86B]/75" />
                    ) : isCurrent ? (
                      <span className="text-[11px] font-bold text-[#F1D9A0]">Playing</span>
                    ) : (
                      <Play className="h-4 w-4 shrink-0 text-[#D8B572]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* READER MENU SHEET */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-end bg-black/65 backdrop-blur-xs"
          onClick={() => setMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto w-full max-w-md space-y-3 rounded-t-[24px] border-t border-[#A67C3D]/65 bg-[#120E0A] p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-bold text-[#FAF3E3]">Reader Options</p>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-[12px] border border-white/10 bg-[#1A150F] px-3.5 py-2.5">
              <span className="text-[13px] font-medium text-[#E5D7B9]">Text Size</span>
              <div className="flex items-center gap-1.5">
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontScale(sz)}
                    className={`rounded-full px-3 py-1 text-[12px] font-bold uppercase ${
                      fontScale === sz
                        ? 'bg-[#F1D9A0] text-[#23170A]'
                        : 'bg-white/10 text-[#E5D7B9]'
                    }`}
                  >
                    {sz === 'sm' ? 'A-' : sz === 'lg' ? 'A+' : 'A'}
                  </button>
                ))}
              </div>
            </div>

            {bookmark && (
              <button
                type="button"
                onClick={() => {
                  setChapterIndex(bookmark.chapterIndex);
                  handleSeek(bookmark.timeSec);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-[12px] border border-[#A67C3D]/55 bg-[#1A150F] px-3.5 py-3 text-[13px] font-semibold text-[#F1D9A0]"
              >
                <Bookmark className="h-4 w-4 fill-current" />
                <span>
                  Jump to Bookmark (Ch {chapters[bookmark.chapterIndex]?.number ?? 1} •{' '}
                  {formatClock(bookmark.timeSec)})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                const text = `${book.title} by ${authorName || 'Author'} on SibaTune`;
                if (navigator.share) {
                  void navigator.share({title: book.title, text}).catch(() => {});
                } else if (navigator.clipboard) {
                  void navigator.clipboard.writeText(text).catch(() => {});
                  onNotice?.('Audiobook link copied.');
                }
              }}
              className="flex w-full items-center gap-2.5 rounded-[12px] border border-white/10 bg-[#1A150F] px-3.5 py-3 text-[13px] font-semibold text-[#FAF3E3]"
            >
              <Share2 className="h-4 w-4 text-[#D8B572]" />
              <span>Share Audiobook</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(overlay, document.body) : overlay;
}
