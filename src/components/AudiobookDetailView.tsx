import {ArrowLeft, Crown, Pause, Play} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {AudiobookChapter, Song} from '../types/music';
import {AudiobookCover} from './AudiobookCover';

function formatChapterDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const totalSecs = Math.round(sec);
  const mins = Math.floor(totalSecs / 60);
  const rem = totalSecs % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function formatTotalDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const totalMins = Math.max(1, Math.round(sec / 60));
  if (totalMins < 60) return `${totalMins} min`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

interface AudiobookDetailViewProps {
  book: Song;
  onBack: () => void;
  onPlayFull: (book: Song) => void;
  onMissingAudio?: (message: string) => void;
}

export function AudiobookDetailView({
  book,
  onBack,
  onPlayFull,
  onMissingAudio,
}: AudiobookDetailViewProps) {
  const isMakhedama =
    book.id === 'makhedama-album' || book.title.trim().toUpperCase() === 'MAKHEDAMA';
  const authorName = book.author || book.artist;
  const chapters: AudiobookChapter[] =
    Array.isArray(book.chapters) && book.chapters.length > 0
      ? book.chapters
      : [
          {
            id: `${book.id}-ch-1`,
            number: 1,
            title: book.title,
            audioUrl: book.link,
            durationSec: book.durationSec,
          },
        ];

  const totalTime = formatTotalDuration(book.durationSec);
  const metaLine = totalTime
    ? `${chapters.length} ${chapters.length === 1 ? 'Chapter' : 'Chapters'} • ${totalTime}`
    : `${chapters.length} ${chapters.length === 1 ? 'Chapter' : 'Chapters'}`;

  const [playingChapterId, setPlayingChapterId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handlePlayChapter = (ch: AudiobookChapter) => {
    const src = ch.audioUrl || book.link;
    if (!src) {
      onMissingAudio?.(`Audio for "${ch.title}" has not been uploaded yet.`);
      return;
    }

    if (playingChapterId === ch.id && audioRef.current) {
      audioRef.current.pause();
      setPlayingChapterId(null);
      return;
    }

    if (!ch.audioUrl && book.link) {
      onPlayFull(book);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(src);
    audioRef.current = audio;
    audio.onended = () => setPlayingChapterId(null);
    audio.onerror = () => {
      setPlayingChapterId(null);
      onMissingAudio?.(`Could not play "${ch.title}".`);
    };
    void audio
      .play()
      .then(() => setPlayingChapterId(ch.id))
      .catch(() => {
        setPlayingChapterId(null);
        onMissingAudio?.(`Could not play "${ch.title}".`);
      });
  };

  return (
    <div className="space-y-5 pb-28">
      {/* Top Bar */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Audiobooks"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#161615] text-white transition hover:border-[#E2B149] hover:text-[#E2B149] active:scale-95"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </button>
        <span className="text-[15px] font-bold tracking-wide text-white">
          Audiobook
        </span>
        <span className="w-9" aria-hidden="true" />
      </div>

      {/* Hero Cover Showcase: same gold/brown radial glow + big centered book cover + crown */}
      <div className="relative flex min-h-[270px] w-full items-center justify-center overflow-hidden rounded-[18px] border border-[#6E572C]/70 bg-[radial-gradient(circle_at_50%_58%,rgba(196,154,69,0.36),rgba(78,59,24,0.62)_50%,rgba(20,17,12,0.96)_100%)] p-6 shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
        <AudiobookCover
          title={book.title}
          author={authorName}
          coverDataUrl={isMakhedama ? undefined : book.coverDataUrl}
          isMakhedama={isMakhedama}
          isLocked={
            ((book as Song & {status?: string}).status || '').trim().toLowerCase() !==
              'released' && Boolean(book.releaseAtMs && book.releaseAtMs > Date.now())
          }
          status={(book as Song & {status?: string}).status}
          topLabel={isMakhedama ? undefined : 'AUDIOBOOK'}
          className="h-[224px] w-[152px] shadow-[0_14px_30px_rgba(0,0,0,0.88)]"
        />

        {book.isPremiumOnly && (
          <span
            aria-label="Premium audiobook"
            className="absolute top-3.5 right-3.5 flex h-[32px] w-[32px] items-center justify-center rounded-full bg-[#E2B149] text-[#14110A] shadow-[0_3px_12px_rgba(226,177,73,0.45)]"
          >
            <Crown className="h-[18px] w-[18px]" strokeWidth={2.3} />
          </span>
        )}
      </div>

      {/* Metadata & Main Play Button */}
      <div className="space-y-2 text-center">
        <h1 className="text-[22px] font-bold leading-tight text-white">
          {book.title}
        </h1>
        <p className="text-[15px] font-semibold text-[#CCA247]">
          {authorName}
        </p>
        <p className="text-[13px] text-[#8E8E93]">
          {metaLine}
          {book.category ? ` • ${book.category}` : ''}
        </p>
        {book.description && (
          <p className="mx-auto max-w-sm pt-1 text-[13px] leading-relaxed text-[#B8B4AC]">
            {book.description}
          </p>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={() => handlePlayChapter(chapters[0])}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-full bg-[#E2B149] px-7 text-[14px] font-bold text-[#14110A] transition hover:bg-[#EBBC58] active:scale-[0.98]"
          >
            {playingChapterId === chapters[0]?.id ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Play Audiobook</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Chapters List */}
      <section aria-label="Chapters" className="space-y-2.5 pt-2">
        <h2 className="text-[18px] font-bold text-white">Chapters</h2>
        <div className="space-y-2">
          {chapters.map((ch) => {
            const isPlayingThis = playingChapterId === ch.id;
            const durText = formatChapterDuration(ch.durationSec);
            return (
              <div
                key={ch.id}
                className="flex items-center justify-between gap-3 rounded-[14px] border border-[#2C2A25] bg-[#121210] px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#7C6231]/70 bg-[#1B160D] text-[12px] font-bold text-[#E2B149]">
                    {ch.number}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-white">
                      {ch.title}
                    </p>
                    {durText && (
                      <p className="text-[12px] text-[#8E8E93]">{durText}</p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayChapter(ch)}
                  aria-label={isPlayingThis ? `Pause ${ch.title}` : `Play ${ch.title}`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E2B149] text-[#14110A] transition hover:bg-[#EBBC58] active:scale-95"
                >
                  {isPlayingThis ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[0.5px] fill-current" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
