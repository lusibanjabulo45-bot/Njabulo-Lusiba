import {ChevronDown, Edit3, Globe, Pause, Play, Sparkles} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {Song, SyncedLyricLine} from '../types/music';
import {resolveKaraokeCues} from '../utils/audioFingerprint';

interface LyricsDrawerProps {
  song: Song | null;
  isOpen: boolean;
  readOnly?: boolean;
  currentTime?: number;
  duration?: number;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onSeek?: (sec: number) => void;
  onClose: () => void;
  onSaveLyrics: (
    songId: string,
    lyrics: string,
    syncedLyrics?: SyncedLyricLine[],
    language?: string,
  ) => void;
}

export function LyricsDrawer({
  song,
  isOpen,
  readOnly = false,
  currentTime = 0,
  duration = 0,
  isPlaying = false,
  onTogglePlay,
  onSeek,
  onClose,
  onSaveLyrics,
}: LyricsDrawerProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [syncing, setSyncing] = useState(false);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (song) {
      setDraft(song.lyrics ?? '');
      setEditing(false);
    }
  }, [song, isOpen]);

  const cues = useMemo(() => resolveKaraokeCues(song, duration), [duration, song]);

  const activeIndex = useMemo(() => {
    if (cues.length === 0) return -1;
    let idx = cues.findIndex((c) => currentTime >= c.timeSec && currentTime < c.endSec);
    if (idx === -1) {
      for (let i = cues.length - 1; i >= 0; i--) {
        if (currentTime >= cues[i].timeSec) {
          idx = i;
          break;
        }
      }
    }
    return idx;
  }, [cues, currentTime]);

  useEffect(() => {
    if (!isOpen || editing || activeIndex < 0) return;
    activeLineRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
  }, [activeIndex, editing, isOpen]);

  if (!isOpen || !song) return null;

  const hasLyrics = cues.length > 0 || Boolean(song.lyrics && song.lyrics.trim().length > 0);

  const handleSave = async (runAutoSync: boolean) => {
    const cleaned = draft.trim();
    if (!cleaned) {
      onSaveLyrics(song.id, '', [], song.language);
      setEditing(false);
      return;
    }

    if (runAutoSync) {
      setSyncing(true);
      try {
        const resp = await fetch('/api/lyrics/auto-sync', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            title: song.title,
            artist: song.artist,
            lyrics: cleaned,
            durationSec: duration || song.durationSec || 195,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            syncedLyrics?: SyncedLyricLine[];
            language?: string;
          };
          onSaveLyrics(song.id, cleaned, data.syncedLyrics, data.language);
          setEditing(false);
          return;
        }
      } catch {
        // fallback below
      } finally {
        setSyncing(false);
      }
    }

    onSaveLyrics(song.id, cleaned, undefined, song.language);
    setEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black text-white"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lyrics-dialog-title"
    >
      {/* Pure Black + Gold Header */}
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Full-Screen Lyrics"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#0D0D0D] text-white hover:border-[#F5BE3F] hover:text-[#F5BE3F]"
        >
          <ChevronDown className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <h2
            id="lyrics-dialog-title"
            className="truncate text-base font-extrabold tracking-wide text-[#F5BE3F] sm:text-lg"
          >
            {song.title}
          </h2>
          <p className="mt-0.5 flex items-center justify-center gap-2 truncate text-[11px] font-semibold text-white/65">
            <span className="truncate">{song.artist}</span>
            {song.language && (
              <span className="inline-flex items-center gap-1 rounded bg-[#F5BE3F]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#F5BE3F]">
                <Globe className="h-2.5 w-2.5" />
                {song.language}
              </span>
            )}
          </p>
        </div>

        <div className="flex w-10 shrink-0 justify-end">
          {!readOnly && !editing && hasLyrics && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label="Edit Lyrics"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F5BE3F]/60 bg-black text-[#F5BE3F]"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Live Karaoke Body */}
      <div className="flex-1 overflow-y-auto px-6 py-8">
        {editing ? (
          <div className="mx-auto max-w-xl space-y-4">
            <label
              htmlFor="lyrics-textarea"
              className="block text-xs font-extrabold tracking-wider text-[#F5BE3F]"
            >
              PASTE LYRICS OR [MM:SS] LRC TIMESTAMPS (ENGLISH, ISIZULU, ISIXHOSA, SESOTHO...)
            </label>
            <textarea
              id="lyrics-textarea"
              rows={12}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Paste lyrics here — tap Auto-Sync to animate karaoke line-by-line..."
              className="w-full rounded-2xl border border-[#F5BE3F]/60 bg-[#0A0A0A] p-4 text-sm leading-relaxed text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setDraft(song.lyrics ?? '');
                  setEditing(false);
                }}
                className="min-h-[44px] rounded-xl border border-white/25 bg-black px-5 py-2 text-xs font-bold text-white/80"
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleSave(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#D49818] px-5 py-2 text-xs font-extrabold tracking-wider text-black shadow-[0_0_18px_rgba(255,215,0,0.38)] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                <span>{syncing ? 'SYNCING...' : 'AUTO-SYNC KARAOKE ⚡'}</span>
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleSave(false)}
                className="min-h-[44px] rounded-xl bg-[#F5BE3F] px-5 py-2 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
              >
                SAVE LYRICS
              </button>
            </div>
          </div>
        ) : cues.length > 0 ? (
          <div className="mx-auto flex max-w-2xl flex-col items-center space-y-5 py-6 text-center">
            {cues.map((line, idx) => {
              const isCurrent = idx === activeIndex;
              const isPast = activeIndex >= 0 && idx < activeIndex;
              return (
                <button
                  key={`${line.timeSec}-${idx}`}
                  ref={isCurrent ? activeLineRef : null}
                  type="button"
                  onClick={() => onSeek?.(line.timeSec)}
                  className={`w-full rounded-2xl px-4 py-2 transition-all duration-300 ${
                    isCurrent
                      ? 'scale-[1.03] bg-white/[0.04] text-2xl font-black leading-snug text-white sm:text-3xl'
                      : isPast
                        ? 'text-base font-semibold leading-relaxed text-white/35 hover:text-white/70 sm:text-lg'
                        : 'text-lg font-bold leading-relaxed text-white/55 hover:text-white/85 sm:text-xl'
                  }`}
                  style={
                    isCurrent
                      ? {textShadow: '0 0 22px rgba(255,255,255,0.6), 0 0 12px rgba(245,190,63,0.45)'}
                      : undefined
                  }
                >
                  {isCurrent && line.words && line.words.length > 0 ? (
                    <span className="flex flex-wrap justify-center gap-x-2 gap-y-1">
                      {line.words.map((w, wi) => {
                        const wordActive = currentTime >= w.timeSec;
                        return (
                          <span
                            key={`${wi}-${w.word}`}
                            className={`transition-colors duration-150 ${
                              wordActive ? 'text-white' : 'text-white/50'
                            }`}
                          >
                            {w.word}
                          </span>
                        );
                      })}
                    </span>
                  ) : (
                    line.text
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mx-auto mt-16 max-w-md rounded-2xl border border-white/15 bg-[#0A0A0A] p-8 text-center">
            <p className="text-base font-extrabold text-white">
              No lyrics yet - Lyrics will be added by artist
            </p>
            <p className="mt-2 text-xs text-white/55">
              {readOnly
                ? "This is Aybullo's Latest — protected track."
                : 'Artists & uploaders can paste or auto-sync karaoke lyrics here.'}
            </p>
            {!readOnly && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="mt-5 min-h-[44px] rounded-xl bg-[#F5BE3F] px-6 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
              >
                ADD &amp; SYNC LYRICS
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Mini Transport inside Full-Screen Lyrics */}
      {onTogglePlay && !editing && (
        <div className="flex items-center justify-center gap-4 border-t border-white/10 bg-black px-6 py-4">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F5BE3F] text-black gold-btn-glow"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-black text-black" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-black text-black" />
            )}
          </button>
          <span className="text-xs font-bold tracking-wider text-white/65">
            Tap any lyric line to jump to that part of the song
          </span>
        </div>
      )}
    </div>
  );
}
