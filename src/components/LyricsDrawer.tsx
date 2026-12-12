import {useEffect, useState} from 'react';
import type {Song} from '../types/music';

interface LyricsDrawerProps {
  song: Song | null;
  isOpen: boolean;
  readOnly?: boolean;
  onClose: () => void;
  onSaveLyrics: (songId: string, lyrics: string) => void;
}

export function LyricsDrawer({song, isOpen, readOnly = false, onClose, onSaveLyrics}: LyricsDrawerProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (song) {
      setDraft(song.lyrics ?? '');
      setEditing(false);
    }
  }, [song, isOpen]);

  if (!isOpen || !song) return null;

  const hasLyrics = Boolean(song.lyrics && song.lyrics.trim().length > 0);

  const handleSave = () => {
    onSaveLyrics(song.id, draft.trim());
    setEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lyrics-dialog-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] gold-glow sm:rounded-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="min-w-0">
            <h2
              id="lyrics-dialog-title"
              className="truncate text-lg font-bold tracking-wide text-[#F5BE3F]"
            >
              {song.title}
            </h2>
            <p className="truncate text-xs text-white/70">
              {song.artist} · Offline Lyrics
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] whitespace-nowrap shrink-0 rounded-lg border border-[#F5BE3F]/70 bg-black px-4 py-2 text-xs font-bold tracking-wider text-[#F5BE3F] transition hover:bg-[#F5BE3F]/15"
          >
            CLOSE
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {editing ? (
            <div className="space-y-4">
              <label htmlFor="lyrics-textarea" className="block text-xs font-bold tracking-wider text-[#F5BE3F]">
                PASTE OR WRITE LYRICS (SAVED OFFLINE ON DEVICE)
              </label>
              <textarea
                id="lyrics-textarea"
                rows={10}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Paste real lyrics for this track here..."
                className="w-full rounded-xl border border-[#F5BE3F]/60 bg-black p-4 text-sm leading-relaxed text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(song.lyrics ?? '');
                    setEditing(false);
                  }}
                  className="min-h-[44px] rounded-xl border border-white/25 bg-black px-5 py-2 text-xs font-bold tracking-wider text-white/80 hover:border-[#F5BE3F] hover:text-[#F5BE3F]"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="min-h-[44px] rounded-xl bg-[#F5BE3F] px-6 py-2 text-xs font-extrabold tracking-wider text-black gold-btn-glow transition active:scale-[0.98]"
                >
                  SAVE LYRICS OFFLINE
                </button>
              </div>
            </div>
          ) : hasLyrics ? (
            <div className="space-y-6">
              <pre className="whitespace-pre-wrap font-sans text-base leading-8 text-white">
                {song.lyrics}
              </pre>
              {!readOnly && (
                <div className="border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="min-h-[44px] rounded-xl border border-[#F5BE3F]/70 bg-black px-5 py-2 text-xs font-bold tracking-wider text-[#F5BE3F] transition hover:bg-[#F5BE3F]/15"
                  >
                    EDIT LYRICS
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-white/15 bg-black p-6 text-center">
              <p className="text-base font-semibold text-white">
                {song.isInstrumental
                  ? 'Instrumental Track — No Vocals'
                  : 'No lyrics saved for this song yet.'}
              </p>
              <p className="mt-2 text-sm text-white/65">
                {readOnly
                  ? "This is Aybullo's Latest — protected for play only."
                  : song.isInstrumental
                    ? 'Add performance notes or beat timestamps below to keep them offline.'
                    : 'Add real lyrics for this track and they will stay saved offline on your phone.'}
              </p>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="mt-5 min-h-[44px] rounded-xl bg-[#F5BE3F] px-6 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow transition active:scale-[0.98]"
                >
                  ADD LYRICS
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
