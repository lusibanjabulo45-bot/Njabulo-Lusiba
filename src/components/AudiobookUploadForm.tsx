import {
  AlertTriangle,
  BookOpen,
  Check,
  Crown,
  ImagePlus,
  Loader2,
  Mic,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {useRef, useState, type ChangeEvent} from 'react';
import type {AudiobookCategory, AudiobookChapter, SocialProfile, Song} from '../types/music';
import {parseAudioFileMetadata} from '../utils/audioFingerprint';
import {publishUploadedSongToFirestore} from '../utils/socialService';
import {
  ACCEPTED_AUDIO_ACCEPT,
  MAX_AUDIO_BYTES,
  formatTransferSize,
} from '../utils/audioUpload';

const AUDIOBOOK_CATEGORIES: AudiobookCategory[] = ['Story', 'Motivation', 'History', 'Comedy'];
const FREE_MAX_CHAPTERS = 5;

type AudioUploadStatus = 'idle' | 'uploading' | 'done' | 'error';

interface ChapterDraft {
  id: string;
  title: string;
  file: File | null;
  audioUrl: string;
  durationSec: number;
  uploadedBytes: number;
  totalBytes: number;
  progress: number;
  status: AudioUploadStatus;
  error?: string;
}

interface PreviewDraft {
  file: File | null;
  audioUrl: string;
  durationSec: number;
  uploadedBytes: number;
  totalBytes: number;
  progress: number;
  status: AudioUploadStatus;
  error?: string;
}

type UploadAudioFn = (
  file: File,
  onProgress: (pct: number, loadedBytes: number) => void,
) => Promise<{audioUrl: string; sizeBytes: number}>;

interface AudiobookUploadFormProps {
  isPremium: boolean;
  currentProfile: SocialProfile | null;
  currentUserEmail?: string | null;
  uploadAudioFile: UploadAudioFn;
  onPublished: (audiobook: Song) => void;
  onOpenPremium: () => void;
  onClose: () => void;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

function createEmptyChapter(number: number): ChapterDraft {
  return {
    id: `ch-${Date.now()}-${number}`,
    title: `Chapter ${number}`,
    file: null,
    audioUrl: '',
    durationSec: 0,
    uploadedBytes: 0,
    totalBytes: 0,
    progress: 0,
    status: 'idle',
  };
}

export function AudiobookUploadForm({
  isPremium,
  currentProfile,
  currentUserEmail,
  uploadAudioFile,
  onPublished,
  onOpenPremium,
  onClose,
}: AudiobookUploadFormProps) {
  const coverRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<{kind: 'preview'} | {kind: 'chapter'; id: string} | null>(null);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState(currentProfile?.displayName || '');
  const [narrator, setNarrator] = useState('');
  const [category, setCategory] = useState<AudiobookCategory>('Story');
  const [description, setDescription] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  const [coverDataUrl, setCoverDataUrl] = useState('');
  const [preview, setPreview] = useState<PreviewDraft>({
    file: null,
    audioUrl: '',
    durationSec: 0,
    uploadedBytes: 0,
    totalBytes: 0,
    progress: 0,
    status: 'idle',
  });
  const [isPremiumOnly, setIsPremiumOnly] = useState(false);
  const [chapters, setChapters] = useState<ChapterDraft[]>(() => [createEmptyChapter(1)]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateChapter = (id: string, patch: Partial<ChapterDraft>) => {
    setChapters((prev) => prev.map((c) => (c.id === id ? {...c, ...patch} : c)));
  };

  const handleCoverPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setCoverDataUrl(dataUrl);
    } catch {
      setError('Could not read cover image.');
    }
  };

  const runSharedAudioUpload = async (
    target: {kind: 'preview'} | {kind: 'chapter'; id: string},
    file: File,
  ) => {
    setError('');

    if (file.size > MAX_AUDIO_BYTES) {
      const sizeMsg = `File is ${formatTransferSize(file.size)}. Max limit is 250 MB per track.`;
      if (target.kind === 'preview') {
        setPreview((prev) => ({
          ...prev,
          file,
          status: 'error',
          progress: 0,
          uploadedBytes: 0,
          totalBytes: file.size,
          error: sizeMsg,
        }));
      } else {
        updateChapter(target.id, {
          file,
          status: 'error',
          progress: 0,
          uploadedBytes: 0,
          totalBytes: file.size,
          error: sizeMsg,
        });
      }
      return;
    }

    // Show selected file immediately and start the exact same XHR upload used for songs
    if (target.kind === 'preview') {
      setPreview({
        file,
        audioUrl: '',
        durationSec: 0,
        uploadedBytes: 0,
        totalBytes: file.size,
        progress: 6,
        status: 'uploading',
        error: undefined,
      });
    } else {
      updateChapter(target.id, {
        file,
        audioUrl: '',
        durationSec: 0,
        uploadedBytes: 0,
        totalBytes: file.size,
        progress: 6,
        status: 'uploading',
        error: undefined,
      });
    }

    // Parse duration in the background with timeout guard so it never blocks or stalls upload
    void parseAudioFileMetadata(file)
      .then((meta) => {
        if (meta.durationSec > 0) {
          if (target.kind === 'preview') {
            setPreview((prev) =>
              prev.file === file ? {...prev, durationSec: meta.durationSec} : prev,
            );
          } else {
            setChapters((prev) =>
              prev.map((c) =>
                c.id === target.id && c.file === file
                  ? {...c, durationSec: meta.durationSec}
                  : c,
              ),
            );
          }
        }
      })
      .catch(() => {
        // Duration metadata is optional
      });

    try {
      const uploaded = await uploadAudioFile(file, (pct, loadedBytes) => {
        if (target.kind === 'preview') {
          setPreview((prev) => ({
            ...prev,
            status: 'uploading',
            progress: pct,
            uploadedBytes: loadedBytes,
          }));
        } else {
          updateChapter(target.id, {
            status: 'uploading',
            progress: pct,
            uploadedBytes: loadedBytes,
          });
        }
      });

      if (target.kind === 'preview') {
        setPreview((prev) => ({
          ...prev,
          status: 'done',
          progress: 100,
          uploadedBytes: file.size,
          totalBytes: file.size,
          audioUrl: uploaded.audioUrl,
          error: undefined,
        }));
      } else {
        updateChapter(target.id, {
          status: 'done',
          progress: 100,
          uploadedBytes: file.size,
          totalBytes: file.size,
          audioUrl: uploaded.audioUrl,
          error: undefined,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed. Tap Retry.';
      if (target.kind === 'preview') {
        setPreview((prev) => ({
          ...prev,
          status: 'error',
          progress: 0,
          error: msg,
        }));
      } else {
        updateChapter(target.id, {
          status: 'error',
          progress: 0,
          error: msg,
        });
      }
    }
  };

  // Single shared onChange handler (mirrors UploadView song file picker)
  const handleSharedAudioSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    const target = uploadTargetRef.current;
    uploadTargetRef.current = null;
    if (!file || !target) return;
    void runSharedAudioUpload(target, file);
  };

  const openAudioPicker = (target: {kind: 'preview'} | {kind: 'chapter'; id: string}) => {
    uploadTargetRef.current = target;
    audioInputRef.current?.click();
  };

  const handleAddChapter = () => {
    if (!isPremium && chapters.length >= FREE_MAX_CHAPTERS) {
      setError(
        `Free accounts can add up to ${FREE_MAX_CHAPTERS} chapters. Upgrade to Premium for unlimited chapters.`,
      );
      return;
    }
    setError('');
    setChapters((prev) => [...prev, createEmptyChapter(prev.length + 1)]);
  };

  const handleRemoveChapter = (id: string) => {
    setChapters((prev) => (prev.length <= 1 ? prev : prev.filter((c) => c.id !== id)));
  };

  const handlePublish = async () => {
    setError('');
    if (!title.trim()) {
      setError('Please enter an audiobook title.');
      return;
    }
    if (!author.trim()) {
      setError('Please enter the author name.');
      return;
    }
    if (!isPremium && chapters.length > FREE_MAX_CHAPTERS) {
      setError(`Free plan allows max ${FREE_MAX_CHAPTERS} chapters.`);
      return;
    }
    if (preview.status === 'uploading' || chapters.some((c) => c.status === 'uploading')) {
      setError('Please wait for audio uploads to finish before publishing.');
      return;
    }
    const readyChapters = chapters.filter((c) => c.audioUrl.trim().length > 0);
    if (readyChapters.length === 0 && !preview.audioUrl) {
      setError('Please upload at least one chapter audio file.');
      return;
    }

    setSubmitting(true);
    try {
      const releaseAtMs = releaseDate
        ? new Date(`${releaseDate}T00:00:00`).getTime()
        : undefined;
      const validReleaseAtMs =
        releaseAtMs && Number.isFinite(releaseAtMs) ? releaseAtMs : undefined;

      const builtChapters: AudiobookChapter[] = readyChapters.map((c, idx) => ({
        id: c.id,
        number: idx + 1,
        title: c.title.trim() || `Chapter ${idx + 1}`,
        audioUrl: c.audioUrl,
        durationSec: c.durationSec || undefined,
      }));

      const totalDurationSec = builtChapters.reduce((sum, ch) => sum + (ch.durationSec || 0), 0);
      const id = `ab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const primaryAudio = builtChapters[0]?.audioUrl || preview.audioUrl;

      const audiobook: Song = {
        id,
        title: title.trim(),
        artist: author.trim(),
        author: author.trim(),
        narrator: narrator.trim() || author.trim(),
        category,
        genre: category,
        mediaType: 'audiobook',
        description: description.trim(),
        releaseDate: releaseDate || new Date().toISOString().slice(0, 10),
        releaseAtMs: validReleaseAtMs,
        coverDataUrl: coverDataUrl || undefined,
        link: primaryAudio,
        previewAudioUrl: preview.audioUrl || undefined,
        chapters: builtChapters,
        durationSec: totalDurationSec || preview.durationSec || undefined,
        isPremiumOnly,
        pinned: false,
        isUploaded: true,
        uploaderUid: currentProfile?.uid,
        uploaderEmail: currentUserEmail || undefined,
        addedAt: Date.now(),
        kind: 'song',
      };

      const res = await fetch('/api/uploaded-songs', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(audiobook),
      });
      if (!res.ok) {
        throw new Error('Failed to save audiobook');
      }

      void publishUploadedSongToFirestore(audiobook).catch(() => {});
      onPublished(audiobook);
      onClose();
    } catch {
      setError('Could not publish audiobook. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderProgressRow = (
    item: PreviewDraft | ChapterDraft,
    onRetry: () => void,
  ) => {
    if (item.status === 'idle') return null;
    const isDone = item.status === 'done';
    const isError = item.status === 'error';
    const pct = Math.max(0, Math.min(100, item.progress));

    return (
      <div className="mt-2.5 rounded-xl border border-white/10 bg-black/70 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold text-white">
              {item.file?.name || 'Audio file'}
            </p>
            <p className="mt-0.5 font-mono-tabular text-[10px] text-white/60">
              {isError
                ? item.error || 'Upload failed'
                : `${formatTransferSize(item.uploadedBytes)} of ${formatTransferSize(item.totalBytes)}${
                    isDone && item.durationSec > 0
                      ? ` · ${Math.max(1, Math.ceil(item.durationSec / 60))}m`
                      : ''
                  }`}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isDone ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#22C55E]/20 px-2 py-0.5 text-[10px] font-black text-[#22C55E]">
                <Check className="h-3 w-3" strokeWidth={3} />
                100%
              </span>
            ) : isError ? (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded-full border border-[#FF2E4D]/60 bg-[#FF2E4D]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#FF7A8F]"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] font-black text-[#FFD700]">
                <Loader2 className="h-3 w-3 animate-spin" />
                {pct}%
              </span>
            )}
          </div>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${isError ? 100 : pct}%`,
              background: isError
                ? '#FF2E4D'
                : isDone
                  ? '#22C55E'
                  : 'linear-gradient(90deg, #FFD700 0%, #FFB800 100%)',
            }}
          />
        </div>

        {isDone ? (
          <p className="mt-1.5 text-[10px] font-bold text-[#22C55E]">Done! Ready to publish</p>
        ) : isError ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#FF7A8F]">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            <span>{item.error || 'Upload failed. Tap Retry.'}</span>
          </p>
        ) : (
          <p className="mt-1.5 text-[10px] font-bold text-[#FFD700]">Uploading audio...</p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 text-left">
      {/* Single hidden audio input reusing exact song accept list & button-triggered flow */}
      <input
        ref={audioInputRef}
        type="file"
        accept={ACCEPTED_AUDIO_ACCEPT}
        onChange={handleSharedAudioSelected}
        className="sr-only"
      />

      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#FFC107]/35 bg-[#121212] p-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFC107] text-black">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-black text-white">Audiobook Studio</p>
            <p className="text-[11px] text-[#A1A1AA]">
              {isPremium
                ? 'Premium: Unlimited chapters'
                : `Free plan: Max ${FREE_MAX_CHAPTERS} chapters`}
            </p>
          </div>
        </div>
        {!isPremium && (
          <button
            type="button"
            onClick={onOpenPremium}
            className="inline-flex items-center gap-1 rounded-full bg-[#FFC107] px-3 py-1 text-[10px] font-black text-black"
          >
            <Crown className="h-3 w-3" />
            <span>Unlimited</span>
          </button>
        )}
      </div>

      {/* Cover Picker */}
      <div className="flex items-center gap-3">
        <input
          ref={coverRef}
          type="file"
          accept="image/*"
          onChange={handleCoverPick}
          className="sr-only"
        />
        <button
          type="button"
          onClick={() => coverRef.current?.click()}
          className="flex h-24 w-24 shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#FFC107]/55 bg-[#141414] text-[#FFC107] transition hover:bg-[#1C1A12]"
        >
          {coverDataUrl ? (
            <img src={coverDataUrl} alt="Audiobook cover" className="h-full w-full object-cover" />
          ) : (
            <>
              <ImagePlus className="h-6 w-6" />
              <span className="mt-1 text-[10px] font-bold">Cover</span>
            </>
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Audiobook Title *"
            className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#141414] px-3 text-sm font-semibold text-white placeholder-white/40 focus:border-[#FFC107] focus:outline-none"
          />
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Author Name *"
            className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#141414] px-3 text-sm text-white placeholder-white/40 focus:border-[#FFC107] focus:outline-none"
          />
        </div>
      </div>

      {/* Narrator + Release Date */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] font-bold text-white/70">Narrator</label>
          <input
            type="text"
            value={narrator}
            onChange={(e) => setNarrator(e.target.value)}
            placeholder="Narrated by..."
            className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#141414] px-3 text-sm text-white placeholder-white/40 focus:border-[#FFC107] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold text-white/70">
            Release Date (future = Upcoming)
          </label>
          <input
            type="date"
            value={releaseDate}
            onChange={(e) => setReleaseDate(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#141414] px-3 text-sm text-white focus:border-[#FFC107] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div>
        <label className="mb-1.5 block text-[11px] font-bold text-white/70">Category</label>
        <div className="flex flex-wrap gap-2">
          {AUDIOBOOK_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#FFC107] bg-[#FFC107] text-black'
                    : 'border-white/15 bg-[#141414] text-white/80 hover:border-[#FFC107]/50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="mb-1 block text-[11px] font-bold text-white/70">Description</label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this audiobook about?"
          className="w-full rounded-xl border border-white/15 bg-[#141414] p-3 text-sm text-white placeholder-white/40 focus:border-[#FFC107] focus:outline-none"
        />
      </div>

      {/* Voice Preview Audio (Optional) — reuses exact song upload handler & progress UI */}
      <div className="rounded-xl border border-white/15 bg-[#141414] px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Mic className="h-4 w-4 shrink-0 text-[#FFC107]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">Voice Preview (Optional)</p>
              <p className="truncate text-[10px] text-[#A1A1AA]">
                {preview.status === 'done'
                  ? 'Preview audio uploaded'
                  : 'Short voice intro for Upcoming card'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={preview.status === 'uploading'}
            onClick={() => openAudioPicker({kind: 'preview'})}
            className="shrink-0 rounded-full border border-[#FFC107]/60 bg-black px-3 py-1.5 text-[11px] font-bold text-[#FFC107] disabled:opacity-50"
          >
            {preview.status === 'uploading'
              ? `${preview.progress}%`
              : preview.audioUrl
                ? 'Replace'
                : 'Upload'}
          </button>
        </div>

        {renderProgressRow(preview, () => {
          if (preview.file) {
            void runSharedAudioUpload({kind: 'preview'}, preview.file);
          }
        })}
      </div>

      {/* Premium Audiobook Toggle */}
      <button
        type="button"
        onClick={() => setIsPremiumOnly((v) => !v)}
        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
          isPremiumOnly
            ? 'border-[#FFC107] bg-[#1A1405]'
            : 'border-white/15 bg-[#141414]'
        }`}
      >
        <div className="flex items-center gap-2">
          <Crown className={`h-4 w-4 ${isPremiumOnly ? 'text-[#FFC107]' : 'text-white/50'}`} />
          <span className="text-xs font-bold text-white">Premium-Only Audiobook</span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
            isPremiumOnly ? 'bg-[#FFC107] text-black' : 'bg-white/10 text-white/70'
          }`}
        >
          {isPremiumOnly ? 'PREMIUM' : 'FREE'}
        </span>
      </button>

      {/* Chapters Section — reuses exact song upload handler & progress UI */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-black uppercase tracking-wider text-[#FFC107]">
            Chapters ({chapters.length}
            {!isPremium ? `/${FREE_MAX_CHAPTERS}` : ''})
          </p>
          <button
            type="button"
            onClick={handleAddChapter}
            className="inline-flex items-center gap-1 rounded-full bg-[#FFC107] px-3 py-1.5 text-[11px] font-black text-black active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Chapter</span>
          </button>
        </div>

        <div className="space-y-2">
          {chapters.map((ch, idx) => (
            <div
              key={ch.id}
              className="rounded-xl border border-white/15 bg-[#121212] p-3"
            >
              <div className="flex items-center gap-2">
                <span className="font-numbers text-xs font-black text-[#FFC107]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <input
                  type="text"
                  value={ch.title}
                  onChange={(e) => updateChapter(ch.id, {title: e.target.value})}
                  placeholder={`Chapter ${idx + 1} title`}
                  className="min-h-[38px] min-w-0 flex-1 rounded-lg border border-white/10 bg-black px-2.5 text-xs font-semibold text-white placeholder-white/40 focus:border-[#FFC107] focus:outline-none"
                />
                {chapters.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveChapter(ch.id)}
                    aria-label={`Remove chapter ${idx + 1}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-white/60 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={ch.status === 'uploading'}
                  onClick={() => openAudioPicker({kind: 'chapter', id: ch.id})}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#FFC107]/45 bg-black px-3 py-1.5 text-[11px] font-bold text-[#FFC107] disabled:opacity-50"
                >
                  {ch.status === 'uploading' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {ch.status === 'uploading'
                      ? `Uploading ${ch.progress}%`
                      : ch.audioUrl
                        ? 'Replace Audio'
                        : 'Upload Chapter Audio'}
                  </span>
                </button>
                <span className="truncate text-[10px] text-[#A1A1AA]">
                  {ch.status === 'idle' ? 'No audio yet' : ch.status === 'done' ? 'Uploaded' : ''}
                </span>
              </div>

              {renderProgressRow(ch, () => {
                if (ch.file) {
                  void runSharedAudioUpload({kind: 'chapter', id: ch.id}, ch.file);
                }
              })}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-[#FFC107]/40 bg-[#1A1405] px-3 py-2 text-xs font-semibold text-[#FFC107]">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={submitting}
        onClick={() => void handlePublish()}
        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#FFC107] px-5 text-sm font-black uppercase tracking-wide text-black transition hover:bg-[#FFD038] disabled:opacity-60"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>{submitting ? 'Publishing Audiobook...' : 'Publish Audiobook'}</span>
      </button>
    </div>
  );
}
