import {Check, Image as ImageIcon, Lock} from 'lucide-react';
import {useState, type ChangeEvent, type FormEvent} from 'react';
import type {Song} from '../types/music';
import {ElectricALogo} from './ElectricALogo';

interface CreatePlaylistModalProps {
  isOpen: boolean;
  songs: Song[];
  protectedLatestSongId?: string;
  onProtectedBlocked?: () => void;
  onClose: () => void;
  onCreatePlaylist: (payload: {
    name: string;
    artist: string;
    coverDataUrl?: string;
    songIds: string[];
  }) => Promise<void>;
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
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read cover image'));
    reader.readAsDataURL(file);
  });
}

export function CreatePlaylistModal({
  isOpen,
  songs,
  protectedLatestSongId,
  onProtectedBlocked,
  onClose,
  onCreatePlaylist,
}: CreatePlaylistModalProps) {
  const [name, setName] = useState('');
  const [artist, setArtist] = useState('AYBULLO');
  const [coverDataUrl, setCoverDataUrl] = useState<string | undefined>(undefined);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleSong = (id: string) => {
    if (protectedLatestSongId && id === protectedLatestSongId) {
      setErrorMsg("This is Aybullo's Latest - Cannot add to playlist");
      onProtectedBlocked?.();
      return;
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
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
    setName('');
    setArtist('AYBULLO');
    setCoverDataUrl(undefined);
    setSelectedIds(new Set());
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Type a playlist name (e.g. My Gqom Hits or Sunday Vibes).');
      return;
    }
    if (selectedIds.size === 0) {
      setErrorMsg('Select at least 1 song from the list.');
      return;
    }

    setSaving(true);
    try {
      await onCreatePlaylist({
        name: name.trim(),
        artist: artist.trim() || 'AYBULLO',
        coverDataUrl,
        songIds: Array.from(selectedIds),
      });
      resetAndClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create playlist.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-playlist-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-6 gold-glow sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 id="create-playlist-title" className="text-xl font-extrabold tracking-wide text-[#F5BE3F]">
              CREATE PLAYLIST
            </h2>
            <p className="mt-1 text-xs text-white/70">
              Name your playlist, choose a cover, and select songs.
            </p>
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
          {/* Cover picker + Name */}
          <div className="flex items-center gap-4">
            <label
              htmlFor="playlist-cover-input"
              className="relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-[#FFD700]/35 bg-black"
              title="Choose playlist cover"
            >
              {coverDataUrl ? (
                <img src={coverDataUrl} alt="Playlist cover preview" className="h-full w-full object-cover" />
              ) : (
                <ElectricALogo compact className="h-full w-full" />
              )}
              <input
                id="playlist-cover-input"
                type="file"
                accept="image/*"
                onChange={handleCoverChange}
                className="sr-only"
              />
            </label>

            <div className="min-w-0 flex-1 space-y-2">
              <label
                htmlFor="playlist-cover-input"
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[#F5BE3F]/70 bg-black px-3 py-1.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                <ImageIcon className="h-4 w-4" />
                <span>{coverDataUrl ? 'CHANGE COVER' : 'CHOOSE COVER'}</span>
              </label>
              {coverDataUrl && (
                <button
                  type="button"
                  onClick={() => setCoverDataUrl(undefined)}
                  className="ml-2 text-xs font-semibold text-white/60 hover:text-white"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="playlist-name-input" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
              PLAYLIST NAME
            </label>
            <input
              id="playlist-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. My Gqom Hits or Sunday Vibes"
              className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="playlist-artist-input" className="mb-1.5 block text-xs font-bold tracking-wider text-[#F5BE3F]">
              ARTIST NAME
            </label>
            <input
              id="playlist-artist-input"
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="AYBULLO"
              className="min-h-[44px] w-full rounded-xl border border-white/20 bg-black px-4 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#F5BE3F] focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-[#F5BE3F]">
                ADD SONGS FROM LIST
              </span>
              <span className="text-xs font-semibold text-white/65">
                {selectedIds.size} selected
              </span>
            </div>

            <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-white/15 bg-black p-2.5">
              {songs.map((song) => {
                const isProtected = Boolean(protectedLatestSongId && song.id === protectedLatestSongId);
                const checked = !isProtected && selectedIds.has(song.id);
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => toggleSong(song.id)}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition ${
                      isProtected
                        ? 'border-white/10 bg-[#0A0A0A] text-white/60'
                        : checked
                          ? 'border-[#F5BE3F] bg-[#1A1408] text-white'
                          : 'border-white/10 bg-[#0A0A0A] text-white/80 hover:border-white/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{song.title}</p>
                      <p className="truncate text-[11px] text-white/55">
                        {isProtected ? "Aybullo's Latest · Protected" : song.artist}
                      </p>
                    </div>
                    {isProtected ? (
                      <span
                        title="Protected Latest Drop"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#F5BE3F]/40 bg-black text-[#F5BE3F]"
                      >
                        <Lock className="h-3.5 w-3.5" strokeWidth={2.4} />
                      </span>
                    ) : (
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-[#F5BE3F] bg-[#F5BE3F] text-black'
                            : 'border-white/30 bg-black text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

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
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[#F5BE3F] px-6 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow transition active:scale-[0.98] disabled:opacity-50"
            >
              {saving ? 'CREATING...' : 'CREATE PLAYLIST'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
