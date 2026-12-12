import {Image as ImageIcon, Music} from 'lucide-react';
import {useState, type ChangeEvent, type FormEvent} from 'react';
import type {Song} from '../types/music';

interface AddSongModalProps {
  isOpen: boolean;
  mode: 'song' | 'beat' | 'video';
  attachTargetSong: Song | null;
  onClose: () => void;
  onAddAudioItem: (payload: {
    kind: 'song' | 'beat';
    title: string;
    artist: string;
    link: string;
    lyrics: string;
    coverDataUrl?: string;
    file: File | null;
  }) => Promise<void>;
  onAddVideoItem: (payload: {title: string; url: string}) => void;
  onAttachFileToSong: (song: Song, file: File) => Promise<void>;
}

async function resizeCoverToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const size = 360;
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
        resolve(canvas.toDataURL('image/jpeg', 0.82));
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
  attachTargetSong,
  onClose,
  onAddAudioItem,
  onAddVideoItem,
  onAttachFileToSong,
}: AddSongModalProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('Aybullo');
  const [link, setLink] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [coverDataUrl, setCoverDataUrl] = useState<string | undefined>(undefined);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setErrorMsg(null);
    if (file && !attachTargetSong && !title.trim()) {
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
    setArtist('Aybullo');
    setLink('');
    setLyrics('');
    setCoverDataUrl(undefined);
    setSelectedFile(null);
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (attachTargetSong) {
      if (!selectedFile) {
        setErrorMsg('Please choose an audio file (MP3, WAV, M4A, OGG) from your device.');
        return;
      }
      setSubmitting(true);
      try {
        await onAttachFileToSong(attachTargetSong, selectedFile);
        resetAndClose();
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to save audio file offline.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'video') {
      if (!title.trim()) {
        setErrorMsg('Enter the video title.');
        return;
      }
      if (!link.trim()) {
        setErrorMsg('Paste a video link (YouTube, TikTok, Instagram, or MP4 URL).');
        return;
      }
      onAddVideoItem({title: title.trim(), url: link.trim()});
      resetAndClose();
      return;
    }

    if (!title.trim()) {
      setErrorMsg(mode === 'beat' ? 'Enter the beat name.' : 'Enter the song title.');
      return;
    }
    if (!selectedFile && !link.trim()) {
      setErrorMsg('Select an audio file from your phone OR paste a link.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddAudioItem({
        kind: mode === 'beat' ? 'beat' : 'song',
        title: title.trim(),
        artist: artist.trim() || 'Aybullo',
        link: link.trim(),
        lyrics: lyrics.trim(),
        coverDataUrl,
        file: selectedFile,
      });
      resetAndClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save item.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle = attachTargetSong
    ? 'SAVE AUDIO OFFLINE FOR TRACK'
    : mode === 'beat'
      ? 'ADD NEW BEAT'
      : mode === 'video'
        ? 'ADD VIDEO LINK'
        : 'ADD NEW SONG';

  const modalSubtitle = attachTargetSong
    ? attachTargetSong.title
    : mode === 'beat'
      ? 'Upload an Amapiano beat file or paste a beat link.'
      : mode === 'video'
        ? 'Save an AYBULLO music video, live set, or visual link.'
        : "Your 5 BAB'LUSIBA pinned songs always stay at the top.";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-song-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-6 gold-glow sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 id="add-song-title" className="text-xl font-extrabold tracking-wide text-[#F5BE3F]">
              {modalTitle}
            </h2>
            <p className="mt-1 text-xs text-white/70">{modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="min-h-[44px] whitespace-nowrap shrink-0 rounded-lg border border-[#F5BE3F]/70 bg-black px-4 py-2 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
          >
            CLOSE
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {attachTargetSong && (
            <div className="rounded-xl border border-[#F5BE3F]/40 bg-black p-4 text-xs leading-relaxed text-white/85">
              Select the audio file from your phone once to save it inside AYBULLO for 100% offline Airplane Mode playback.
            </div>
          )}

          {!attachTargetSong && mode !== 'video' && (
            <div className="flex items-center gap-4">
              <label
                htmlFor="song-cover-input"
                className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-[#F5BE3F]/60 bg-[#1A1A1A]"
              >
                {coverDataUrl ? (
                  <img src={coverDataUrl} alt="Song cover preview" className="h-full w-full object-cover" />
                ) : (
                  <Music className="h-7 w-7 text-white" strokeWidth={2} />
                )}
                <input
                  id="song-cover-input"
                  type="file"
                  accept="image/*"
                  onChange={handleCoverChange}
                  className="sr-only"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="song-cover-input"
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[#F5BE3F]/70 bg-black px-3 py-1.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>{coverDataUrl ? 'CHANGE COVER' : 'CHOOSE COVER'}</span>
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

          {!attachTargetSong && (
            <div>
              <label htmlFor="song-title-input" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
                {mode === 'beat' ? 'BEAT TITLE' : mode === 'video' ? 'VIDEO TITLE' : 'SONG TITLE'}
              </label>
              <input
                id="song-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  mode === 'beat'
                    ? 'e.g. Private School Log Drum Beat'
                    : mode === 'video'
                      ? 'e.g. AYBULLO Live Session'
                      : 'e.g. Track Title'
                }
                className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
              />
            </div>
          )}

          {!attachTargetSong && mode !== 'video' && (
            <div>
              <label htmlFor="song-artist-input" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
                {mode === 'beat' ? 'PRODUCER' : 'ARTIST'}
              </label>
              <input
                id="song-artist-input"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Aybullo"
                className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
              />
            </div>
          )}

          {(attachTargetSong || mode !== 'video') && (
            <div>
              <label htmlFor="song-file-input" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
                AUDIO FILE FROM PHONE (SAVED OFFLINE)
              </label>
              <label
                htmlFor="song-file-input"
                className="flex min-h-[54px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#F5BE3F]/70 bg-black px-4 py-3 text-sm text-white transition hover:border-[#F5BE3F] hover:bg-[#F5BE3F]/10"
              >
                <span className="truncate font-medium">
                  {selectedFile ? selectedFile.name : 'Tap to choose MP3 / M4A / WAV / OGG'}
                </span>
                <span className="whitespace-nowrap shrink-0 rounded-lg bg-[#F5BE3F] px-3 py-1.5 text-xs font-extrabold text-black">
                  BROWSE
                </span>
              </label>
              <input
                id="song-file-input"
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>
          )}

          {!attachTargetSong && (
            <div>
              <label htmlFor="song-link-input" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
                {mode === 'video' ? 'VIDEO LINK (URL)' : 'AUDIO LINK / URL (OPTIONAL IF FILE SELECTED)'}
              </label>
              <input
                id="song-link-input"
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
              />
            </div>
          )}

          {!attachTargetSong && mode === 'song' && (
            <div>
              <label htmlFor="song-lyrics-input" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
                LYRICS (OPTIONAL)
              </label>
              <textarea
                id="song-lyrics-input"
                rows={3}
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder="Paste lyrics here (saved offline)..."
                className="w-full rounded-xl border border-white/20 bg-black p-3 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
              />
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-[#F5BE3F] bg-[#F5BE3F]/15 px-4 py-3 text-xs font-semibold text-white">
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
              className="min-h-[44px] rounded-xl bg-[#F5BE3F] px-6 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow transition active:scale-[0.98] disabled:opacity-50"
            >
              {submitting
                ? 'SAVING...'
                : attachTargetSong
                  ? 'SAVE OFFLINE'
                  : mode === 'beat'
                    ? 'ADD BEAT'
                    : mode === 'video'
                      ? 'ADD VIDEO'
                      : 'ADD SONG'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
