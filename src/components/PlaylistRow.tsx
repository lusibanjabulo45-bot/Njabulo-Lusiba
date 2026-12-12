import {MoreVertical} from 'lucide-react';
import {useState} from 'react';
import type {Playlist} from '../types/music';
import {ElectricALogo} from './ElectricALogo';

interface PlaylistRowProps {
  playlist: Playlist;
  songCount: number;
  isSystemPlaylist?: boolean;
  onPlay: (playlist: Playlist) => void;
  onOpen: (playlist: Playlist) => void;
  onDelete: (playlistId: string) => void;
}

export function PlaylistRow({
  playlist,
  songCount,
  isSystemPlaylist = false,
  onPlay,
  onOpen,
  onDelete,
}: PlaylistRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <div className="flex items-center gap-3 border-b border-white/[0.08] py-2.5 px-1 transition hover:bg-white/[0.03]">
        <button
          type="button"
          onClick={() => onOpen(playlist)}
          className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
        >
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#00D4FF]/20 bg-black">
            {playlist.coverDataUrl ? (
              <img src={playlist.coverDataUrl} alt={playlist.name} className="h-full w-full object-cover" />
            ) : (
              <ElectricALogo compact className="h-full w-full" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white sm:text-[15px]">{playlist.name}</p>
            <p className="mt-0.5 truncate text-xs text-white/65">
              {playlist.artist}
              <span className="ml-2 font-bold text-[#F5BE3F]">
                · {songCount} {songCount === 1 ? 'song' : 'songs'}
              </span>
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label={`Options for playlist ${playlist.name}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <MoreVertical className="h-5 w-5" />
        </button>
      </div>

      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Actions for playlist ${playlist.name}`}
          onClick={() => setMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 gold-glow sm:rounded-2xl"
          >
            <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#00D4FF]/25 bg-black">
                {playlist.coverDataUrl ? (
                  <img src={playlist.coverDataUrl} alt={playlist.name} className="h-full w-full object-cover" />
                ) : (
                  <ElectricALogo compact className="h-full w-full" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-bold text-white">{playlist.name}</h3>
                <p className="truncate text-xs text-white/65">
                  {playlist.artist} · {songCount} {songCount === 1 ? 'song' : 'songs'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onPlay(playlist);
                }}
                className="min-h-[46px] w-full rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
              >
                PLAY PLAYLIST
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpen(playlist);
                }}
                className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                OPEN PLAYLIST
              </button>

              {!isSystemPlaylist && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(playlist.id);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-[#F5BE3F]/80 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                >
                  DELETE PLAYLIST
                </button>
              )}

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black px-4 py-2.5 text-xs font-bold tracking-wider text-white/70 hover:text-white"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
