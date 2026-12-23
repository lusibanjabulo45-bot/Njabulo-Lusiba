import {Image as ImageIcon, Loader2, Music, UploadCloud} from 'lucide-react';
import {type ChangeEvent, type FormEvent, useEffect, useState} from 'react';
import type {BeatMoodOption, BeatPriceOption} from '../types/music';

interface AddSongModalProps {
  isOpen: boolean;
  mode: 'beat' | 'video';
  defaultProducerName?: string;
  onClose: () => void;
  onPublishBeat: (payload: {
    title: string;
    producer: string;
    beatPrice: BeatPriceOption;
    beatMood: BeatMoodOption;
    bpm?: number;
    coverDataUrl?: string;
    file: File;
    onProgress?: (pct: number) => void;
  }) => Promise<void>;
  onAddVideoItem: (payload: {title: string; url: string}) => void;
}

const BEAT_PRICES: BeatPriceOption[] = ['FREE', 'R50', 'R100', 'R200'];
const BEAT_MOODS: BeatMoodOption[] = [
  'Amapiano',
  'Hip Hop',
  'Afrobeat',
  'Gospel',
  'House',
  'Other',
];

async function resizeCoverToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const size = 400;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => reject(new Error('Invalid cover image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read cover image'));
    reader.readAsDataURL(file);
  });
}

export function AddSongModal({
  isOpen,
  mode,
  defaultProducerName = 'AYBULLO',
  onClose,
  onPublishBeat,
  onAddVideoItem,
}: AddSongModalProps) {
  const [title, setTitle] = useState('');
  const [producer, setProducer] = useState(defaultProducerName);
  const [beatPrice, setBeatPrice] = useState<BeatPriceOption>('FREE');
  const [beatMood, setBeatMood] = useState<BeatMoodOption>('Amapiano');
  const [bpmInput, setBpmInput] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [coverDataUrl, setCoverDataUrl] = useState<string | undefined>(undefined);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setProducer(defaultProducerName || 'AYBULLO');
    }
  }, [defaultProducerName, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setErrorMsg(null);
    if (file && !title.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setTitle(cleanName);
    }
  };

  const handleCoverChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeCoverToDataUrl(file);
      setCoverDataUrl(dataUrl);
      setErrorMsg(null);
    } catch {
      setErrorMsg('Please select a valid image file for the cover.');
    }
  };

  const resetAndClose = () => {
    setTitle('');
    setProducer(defaultProducerName || 'AYBULLO');
    setBeatPrice('FREE');
    setBeatMood('Amapiano');
    setBpmInput('');
    setVideoUrl('');
    setCoverDataUrl(undefined);
    setSelectedFile(null);
    setUploadPct(0);
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'video') {
      if (!title.trim()) {
        setErrorMsg('Enter the video title.');
        return;
      }
      if (!videoUrl.trim()) {
        setErrorMsg('Paste a video link (YouTube, TikTok, Instagram, or MP4 URL).');
        return;
      }
      onAddVideoItem({title: title.trim(), url: videoUrl.trim()});
      resetAndClose();
      return;
    }

    if (!title.trim()) {
      setErrorMsg('Enter the Beat Name.');
      return;
    }
    if (!selectedFile) {
      setErrorMsg('Upload a Beat File (.mp3 or .wav).');
      return;
    }

    const parsedBpm = bpmInput.trim() ? Number(bpmInput.trim()) : undefined;
    if (parsedBpm !== undefined && (!Number.isFinite(parsedBpm) || parsedBpm < 30 || parsedBpm > 300)) {
      setErrorMsg('Enter a valid BPM between 30 and 300 (or leave blank).');
      return;
    }

    setSubmitting(true);
    setUploadPct(8);
    try {
      await onPublishBeat({
        title: title.trim(),
        producer: producer.trim() || defaultProducerName || 'AYBULLO',
        beatPrice,
        beatMood,
        bpm: parsedBpm ? Math.round(parsedBpm) : undefined,
        coverDataUrl,
        file: selectedFile,
        onProgress: (pct) => setUploadPct(pct),
      });
      resetAndClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not publish beat.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-6 gold-glow sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 id="add-modal-title" className="text-xl font-extrabold tracking-wide text-[#F5BE3F]">
              {mode === 'beat' ? 'ADD BEAT' : 'ADD VIDEO LINK'}
            </h2>
            <p className="mt-1 text-xs text-white/70">
              {mode === 'beat'
                ? 'Set your price, mood, BPM & upload your beat on SibaTune.'
                : 'Save a SibaTune music video, live set, or visual link.'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="min-h-[42px] shrink-0 whitespace-nowrap rounded-lg border border-[#F5BE3F]/70 bg-black px-4 py-2 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
          >
            CLOSE
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'beat' && (
            <div className="flex items-center gap-4">
              <label
                htmlFor="beat-cover-input"
                className="relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-[#F5BE3F]/65 bg-[#1A1A1A]"
              >
                {coverDataUrl ? (
                  <img
                    src={coverDataUrl}
                    alt="Beat cover preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Music className="h-8 w-8 text-[#F5BE3F]" strokeWidth={2} />
                )}
                <input
                  id="beat-cover-input"
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  className="sr-only"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="beat-cover-input"
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[#F5BE3F]/70 bg-black px-3 py-1.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>{coverDataUrl ? 'CHANGE COVER PHOTO' : 'COVER PHOTO'}</span>
                </label>
                {coverDataUrl && (
                  <button
                    type="button"
                    onClick={() => setCoverDataUrl(undefined)}
                    className="text-xs font-semibold text-white/60 hover:text-white"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="add-title-input"
              className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]"
            >
              {mode === 'beat' ? 'BEAT NAME' : 'VIDEO TITLE'}
            </label>
            <input
              id="add-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={mode === 'beat' ? 'e.g. Private School Log Drum' : 'e.g. AYBULLO Live Session'}
              className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
            />
          </div>

          {mode === 'beat' ? (
            <>
              {/* Beat Price: FREE / R50 / R100 / R200 */}
              <div>
                <span className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
                  BEAT PRICE
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {BEAT_PRICES.map((price) => {
                    const active = beatPrice === price;
                    return (
                      <button
                        key={price}
                        type="button"
                        onClick={() => setBeatPrice(price)}
                        className={`min-h-[42px] rounded-xl border text-xs font-black tracking-wide transition ${
                          active
                            ? 'border-[#FFD700] bg-[#F5BE3F] text-black shadow-[0_0_16px_rgba(245,190,63,0.45)]'
                            : 'border-white/15 bg-black text-white/75 hover:border-[#F5BE3F]/60'
                        }`}
                      >
                        {price}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Beat Mood */}
              <div>
                <span className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
                  BEAT MOOD
                </span>
                <div className="flex flex-wrap gap-2">
                  {BEAT_MOODS.map((mood) => {
                    const active = beatMood === mood;
                    return (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => setBeatMood(mood)}
                        className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'border-[#FFD700] bg-[#FFD700] text-black shadow-[0_0_14px_rgba(255,215,0,0.45)]'
                            : 'border-white/15 bg-black text-white/75 hover:border-[#FFD700]/60'
                        }`}
                      >
                        {mood}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* BPM (optional) + Prod. by */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="beat-bpm-input"
                    className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]"
                  >
                    BPM (OPTIONAL)
                  </label>
                  <input
                    id="beat-bpm-input"
                    type="number"
                    min={30}
                    max={300}
                    value={bpmInput}
                    onChange={(e) => setBpmInput(e.target.value)}
                    placeholder="e.g. 114"
                    className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="beat-producer-input"
                    className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]"
                  >
                    PROD. BY:
                  </label>
                  <input
                    id="beat-producer-input"
                    type="text"
                    value={producer}
                    onChange={(e) => setProducer(e.target.value)}
                    placeholder="Producer Name"
                    className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
                  />
                </div>
              </div>

              {/* Upload Beat File (mp3 / wav) */}
              <div>
                <label
                  htmlFor="beat-file-input"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]"
                >
                  UPLOAD BEAT FILE (MP3 / WAV)
                </label>
                <label
                  htmlFor="beat-file-input"
                  className="flex min-h-[54px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#F5BE3F]/75 bg-black px-4 py-3 text-sm text-white transition hover:border-[#F5BE3F] hover:bg-[#F5BE3F]/10"
                >
                  <span className="flex min-w-0 items-center gap-2 font-medium">
                    <UploadCloud className="h-4 w-4 shrink-0 text-[#F5BE3F]" />
                    <span className="truncate">
                      {selectedFile ? selectedFile.name : 'Choose MP3 or WAV beat file'}
                    </span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-lg bg-[#F5BE3F] px-3 py-1.5 text-xs font-extrabold text-black">
                    SELECT
                  </span>
                </label>
                <input
                  id="beat-file-input"
                  type="file"
                  accept="audio/mpeg,audio/wav,.mp3,.wav"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </div>

              {submitting && uploadPct > 0 && (
                <div className="space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{width: `${Math.min(100, uploadPct)}%`}}
                      className="h-full bg-gradient-to-r from-[#F5BE3F] to-[#FFD700] transition-all"
                    />
                  </div>
                  <p className="text-right font-mono-tabular text-[11px] font-bold text-[#FFD700]">
                    {uploadPct}%
                  </p>
                </div>
              )}
            </>
          ) : (
            <div>
              <label
                htmlFor="video-link-input"
                className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]"
              >
                VIDEO LINK (URL)
              </label>
              <input
                id="video-link-input"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
              />
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-[#FF2E4D]/60 bg-[#FF2E4D]/15 px-4 py-3 text-xs font-semibold text-white">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="min-h-[44px] rounded-xl border border-white/25 bg-black px-5 py-2.5 text-xs font-bold tracking-wider text-white/80 hover:border-[#F5BE3F] hover:text-[#F5BE3F]"
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] px-6 py-2.5 text-xs font-black tracking-wider text-black gold-btn-glow transition active:scale-[0.98] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {submitting
                  ? 'PUBLISHING...'
                  : mode === 'beat'
                    ? 'PUBLISH BEAT'
                    : 'ADD VIDEO'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
