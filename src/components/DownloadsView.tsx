import {CheckCircle2, CloudDownload, Download, MoreVertical, Play, Trash2, WifiOff} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {Song, UserDownloadRecord} from '../types/music';
import {formatBytes} from '../utils/offlineStorage';
import {CoverArtwork} from './CoverArtwork';

interface DownloadsViewProps {
  isOnline: boolean;
  songs: Song[];
  offlineMeta: Map<string, {sizeBytes: number; fileName: string; savedAt: number}>;
  cloudDownloads: UserDownloadRecord[];
  currentSongId: string | null;
  isPlaying: boolean;
  onPlaySong: (song: Song) => void;
  onDownloadSong: (song: Song) => void;
  onRemoveDownload: (songId: string) => Promise<void>;
  onDeleteAllDownloads: () => Promise<void>;
  onClose?: () => void;
}

export function DownloadsView({
  isOnline,
  songs,
  offlineMeta,
  cloudDownloads,
  currentSongId,
  isPlaying,
  onPlaySong,
  onDownloadSong,
  onRemoveDownload,
  onDeleteAllDownloads,
  onClose,
}: DownloadsViewProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [menuSongId, setMenuSongId] = useState<string | null>(null);

  const downloadedEntries = useMemo(() => {
    const byId = new Map(songs.map((s) => [s.id, s]));
    const items: Array<{song: Song; sizeBytes: number; savedAt: number; onThisDevice: boolean}> = [];
    const seen = new Set<string>();

    // Only list songs downloaded from SibaTune (present in app catalog/uploads/beats)
    offlineMeta.forEach((meta, songId) => {
      const found = byId.get(songId);
      if (!found) return;
      seen.add(songId);
      items.push({
        song: found,
        sizeBytes: meta.sizeBytes,
        savedAt: meta.savedAt,
        onThisDevice: true,
      });
    });

    for (const cloud of cloudDownloads) {
      if (seen.has(cloud.songId)) continue;
      const found = byId.get(cloud.songId);
      if (!found) continue;
      items.push({
        song: found,
        sizeBytes: cloud.sizeBytes || 0,
        savedAt: cloud.savedAtMs,
        onThisDevice: false,
      });
    }

    return items.sort((a, b) => b.savedAt - a.savedAt);
  }, [cloudDownloads, offlineMeta, songs]);

  const totalStorageBytes = useMemo(() => {
    let sum = 0;
    offlineMeta.forEach((m) => {
      sum += m.sizeBytes || 0;
    });
    return sum;
  }, [offlineMeta]);

  const activeMenuEntry = downloadedEntries.find((e) => e.song.id === menuSongId) ?? null;

  return (
    <section aria-label="Downloads and Offline Library" className="space-y-4">
      {!isOnline && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#F5BE3F] bg-[#161108] px-4 py-3 text-xs font-extrabold text-[#F5BE3F]"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Offline Mode - Playing Downloads</span>
        </div>
      )}

      <div className="rounded-2xl border border-white/15 bg-[#0D0D0D] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-white">SibaTune Downloads</h1>
            <p className="mt-0.5 text-xs text-white/65">
              {downloadedEntries.length} {downloadedEntries.length === 1 ? 'song' : 'songs'} saved in app · Offline size:{' '}
              <span className="font-mono-tabular font-bold text-[#F5BE3F]">
                {formatBytes(totalStorageBytes)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {downloadedEntries.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirmClearAll) {
                    setConfirmClearAll(false);
                    void onDeleteAllDownloads();
                  } else {
                    setConfirmClearAll(true);
                  }
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#FF2E4D]/60 bg-black px-3 py-1.5 text-xs font-bold text-[#FF7A8F] hover:bg-[#FF2E4D]/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{confirmClearAll ? 'Confirm Delete All' : 'Delete All'}</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] rounded-xl border border-white/20 bg-black px-3 py-1.5 text-xs font-bold text-white/80"
              >
                Back
              </button>
            )}
          </div>
        </div>
      </div>

      {downloadedEntries.length === 0 ? (
        <div className="rounded-2xl border border-white/15 bg-[#0B0B0B] p-8 text-center">
          <Download className="mx-auto h-10 w-10 text-[#F5BE3F]" />
          <p className="mt-3 text-sm font-bold text-white">
            No downloads yet - Tap ⬇️ on any song to save for offline
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-[#0B0B0B] px-3">
          {downloadedEntries.map(({song, sizeBytes, onThisDevice}) => {
            const active = currentSongId === song.id;
            return (
              <div key={song.id} className="flex items-center gap-3 py-3">
                <button
                  type="button"
                  onClick={() => (onThisDevice ? onPlaySong(song) : onDownloadSong(song))}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <CoverArtwork
                    coverDataUrl={song.coverDataUrl}
                    alt={song.title}
                    watermarkSize="xs"
                    className="h-12 w-12 shrink-0 rounded-lg"
                  />

                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-bold ${active ? 'text-[#F5BE3F]' : 'text-white'}`}>
                      {song.title}
                    </p>
                    <p className="truncate text-xs text-white/65">{song.artist}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-[11px] font-semibold">
                      {onThisDevice ? (
                        <span className="inline-flex items-center gap-1 text-[#22C55E]">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Downloaded ✓</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#FFD700]">
                          <CloudDownload className="h-3 w-3" />
                          <span>Synced · Tap to Save Offline</span>
                        </span>
                      )}
                      {sizeBytes > 0 && (
                        <span className="font-mono-tabular text-white/50">· {formatBytes(sizeBytes)}</span>
                      )}
                      {active && isPlaying && <span className="text-[#F5BE3F]">· Playing</span>}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMenuSongId(song.id)}
                  aria-label={`Download options for ${song.title}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/75 hover:bg-white/10"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 3-Dots Download Action Sheet */}
      {activeMenuEntry && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setMenuSongId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-2.5 rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 sm:rounded-2xl"
          >
            <p className="truncate border-b border-white/10 pb-3 text-sm font-extrabold text-white">
              {activeMenuEntry.song.title}
            </p>
            <button
              type="button"
              onClick={() => {
                setMenuSongId(null);
                onPlaySong(activeMenuEntry.song);
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] text-xs font-extrabold text-black"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>PLAY OFFLINE</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const targetId = activeMenuEntry.song.id;
                setMenuSongId(null);
                await onRemoveDownload(targetId);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#FF2E4D]/60 bg-black text-xs font-bold text-[#FF7A8F]"
            >
              Remove Download
            </button>
            <button
              type="button"
              onClick={() => setMenuSongId(null)}
              className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black text-xs font-bold text-white/70"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
