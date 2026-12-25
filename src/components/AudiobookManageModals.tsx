import {Crown, Eye, EyeOff, Loader2, Trash2, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {AudiobookCategory, AudiobookChapter, Song} from '../types/music';

const AUDIOBOOK_CATEGORIES: AudiobookCategory[] = ['Story', 'Motivation', 'History', 'Comedy'];

interface DeleteConfirmModalProps {
  isOpen: boolean;
  message: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  isOpen,
  message,
  busy = false,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Confirm delete"
      onClick={busy ? undefined : onCancel}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[#FF4D5E]/45 bg-[#121214] p-5 text-white shadow-[0_16px_48px_rgba(0,0,0,0.8)]"
      >
        <p className="text-[15px] font-bold leading-snug text-white">{message}</p>
        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[40px] rounded-xl border border-white/15 bg-[#1C1C1F] px-4 text-xs font-bold text-white transition hover:bg-[#27272B] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-extrabold text-white transition hover:bg-[#F43F5E] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface EditAudiobookModalProps {
  book: Song | null;
  saving?: boolean;
  onClose: () => void;
  onSave: (updated: Song, deletedChapterUrls: string[]) => Promise<void>;
  onDeleteBook: (book: Song) => void;
}

export function EditAudiobookModal({
  book,
  saving = false,
  onClose,
  onSave,
  onDeleteBook,
}: EditAudiobookModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<AudiobookCategory>('Story');
  const [description, setDescription] = useState('');
  const [isPremiumOnly, setIsPremiumOnly] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [chapters, setChapters] = useState<AudiobookChapter[]>([]);
  const [deletedChapterUrls, setDeletedChapterUrls] = useState<string[]>([]);
  const [chapterToDelete, setChapterToDelete] = useState<AudiobookChapter | null>(null);

  useEffect(() => {
    if (!book) return;
    setTitle(book.title || '');
    setAuthor(book.author || book.artist || '');
    setCategory(
      book.category === 'Story' ||
        book.category === 'Motivation' ||
        book.category === 'History' ||
        book.category === 'Comedy'
        ? book.category
        : 'Story',
    );
    setDescription(book.description || '');
    setIsPremiumOnly(Boolean(book.isPremiumOnly));
    setIsArchived(Boolean(book.isArchived));
    setChapters(Array.isArray(book.chapters) ? book.chapters.map((c) => ({...c})) : []);
    setDeletedChapterUrls([]);
    setChapterToDelete(null);
  }, [book]);

  if (!book) return null;

  const handleConfirmDeleteChapter = () => {
    if (!chapterToDelete) return;
    if (chapterToDelete.audioUrl) {
      setDeletedChapterUrls((prev) => [...prev, chapterToDelete.audioUrl]);
    }
    setChapters((prev) =>
      prev
        .filter((c) => c.id !== chapterToDelete.id)
        .map((c, idx) => ({...c, number: idx + 1})),
    );
    setChapterToDelete(null);
  };

  const handleSubmit = async () => {
    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();
    if (!cleanTitle || !cleanAuthor) return;

    const totalDuration = chapters.reduce((sum, ch) => sum + (ch.durationSec || 0), 0);
    const updated: Song = {
      ...book,
      title: cleanTitle,
      artist: cleanAuthor,
      author: cleanAuthor,
      category,
      genre: category,
      description: description.trim(),
      isPremiumOnly,
      isArchived,
      chapters,
      link: chapters[0]?.audioUrl || book.link || book.previewAudioUrl || '',
      durationSec: chapters.length > 0 ? totalDuration || book.durationSec : book.durationSec,
    };
    await onSave(updated, deletedChapterUrls);
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${book.title}`}
        onClick={saving ? undefined : onClose}
        className="fixed inset-0 z-[120] flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#F4C430]/45 bg-[#111113] text-white sm:rounded-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="text-[16px] font-extrabold text-white">Edit Audiobook</h2>
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              aria-label="Close edit modal"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black px-3 text-sm font-semibold text-white focus:border-[#F4C430] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
                Author
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black px-3 text-sm text-white focus:border-[#F4C430] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-white/65">
                Category
              </label>
              <div className="flex flex-wrap gap-2">
                {AUDIOBOOK_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      category === cat
                        ? 'border-[#F4C430] bg-[#F4C430] text-black'
                        : 'border-white/15 bg-black text-white/80'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black p-3 text-sm text-white focus:border-[#F4C430] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsPremiumOnly((v) => !v)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  isPremiumOnly
                    ? 'border-[#F4C430] bg-[#211A09] text-[#F4C430]'
                    : 'border-white/15 bg-black text-white/75'
                }`}
              >
                <Crown className="h-3.5 w-3.5" />
                <span>{isPremiumOnly ? 'Premium' : 'Free'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsArchived((v) => !v)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                  isArchived
                    ? 'border-[#F4C430] bg-[#211A09] text-[#F4C430]'
                    : 'border-white/15 bg-black text-white/75'
                }`}
              >
                {isArchived ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{isArchived ? 'Archived' : 'Visible'}</span>
              </button>
            </div>

            {/* Single chapter delete inside Edit page */}
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F4C430]">
                Chapters ({chapters.length})
              </p>
              {chapters.length === 0 ? (
                <p className="rounded-xl border border-white/10 bg-black px-3 py-3 text-xs text-white/50">
                  No chapters left.
                </p>
              ) : (
                <div className="space-y-2">
                  {chapters.map((ch, idx) => (
                    <div
                      key={ch.id}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-black px-3 py-2"
                    >
                      <span className="text-xs font-black text-[#F4C430]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <input
                        type="text"
                        value={ch.title}
                        onChange={(e) =>
                          setChapters((prev) =>
                            prev.map((item) =>
                              item.id === ch.id ? {...item, title: e.target.value} : item,
                            ),
                          )
                        }
                        className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setChapterToDelete(ch)}
                        aria-label={`Delete ${ch.title}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E11D48]/15 text-[#FF4D5E] transition hover:bg-[#E11D48]/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2.5 border-t border-white/10 px-5 py-3.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => onDeleteBook(book)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#FF4D5E]/40 bg-[#E11D48]/10 px-3 text-xs font-bold text-[#FF4D5E] transition hover:bg-[#E11D48]/25 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-white/15 bg-[#1C1C1F] px-4 text-xs font-bold text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || !title.trim() || !author.trim()}
                onClick={() => void handleSubmit()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#F4C430] px-4 text-xs font-extrabold text-black transition hover:bg-[#F7CF4F] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <DeleteConfirmModal
        isOpen={Boolean(chapterToDelete)}
        message={`Delete ${chapterToDelete?.title || 'this chapter'} permanently? This cannot be undone.`}
        onCancel={() => setChapterToDelete(null)}
        onConfirm={handleConfirmDeleteChapter}
      />
    </>
  );
}
