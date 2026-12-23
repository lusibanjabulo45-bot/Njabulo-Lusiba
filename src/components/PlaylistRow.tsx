import {MoreVertical, Play, X} from 'lucide-react';
import {useState} from 'react';
import type {Playlist} from '../types/music';
import {CoverArtwork} from './CoverArtwork';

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
  const countLabel = `${songCount} ${songCount === 1 ? 'song' : 'songs'}`;
  const subtitleLine = `${playlist.name} - ${playlist.artist} - ${countLabel}`;

  return (
    <>
      <div className="flex items-center gap-3 border-b border-white/[0.08] py-2.5 px-1 transition hover:bg-white/[0.03]">
        <button
          type="button"
          onClick={() => onOpen(playlist)}
          className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
        >
          <CoverArtwork
            coverDataUrl={playlist.coverDataUrl}
            alt={playlist.name}
            watermarkSize="sm"
            className="h-14 w-14 shrink-0 rounded-lg border border-[#F5BE3F]/25"
          />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white sm:text-[15px]">{playlist.name}</p>
            <p className="mt-0.5 truncate text-xs text-white/65">
              {playlist.artist}
              <span className="ml-1.5 font-bold text-[#F5BE3F]">· {countLabel}</span>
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Actions for playlist ${playlist.name}`}
          onClick={() => setMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet-slide-up relative w-full max-w-sm rounded-t-[26px] border border-[#F5BE3F]/45 bg-[#0A0A0A] px-5 pt-3 pb-6 shadow-[0_-8px_36px_rgba(0,0,0,0.9),0_0_24px_rgba(245,190,63,0.18)] sm:rounded-2xl sm:pt-4"
          >
            {/* Drag handle on mobile */}
            <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

            {/* Top-right X button */}
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close playlist menu"
              className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/80 text-white/75 transition hover:border-[#F5BE3F] hover:text-[#FFD700]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Compact Header: Cover + Dynamic 'Liked Songs - [User Name] - [X] songs' */}
            <div className="mb-4 flex items-center gap-3 pr-9">
              <CoverArtwork
                coverDataUrl={playlist.coverDataUrl}
                alt={playlist.name}
                watermarkSize="xs"
                className="h-12 w-12 shrink-0 rounded-xl border border-[#F5BE3F]/40"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-extrabold text-white">{playlist.name}</h3>
                <p className="mt-0.5 truncate text-xs font-medium text-[#F5BE3F]">
                  {subtitleLine}
                </p>
              </div>
            </div>

            {/* Clean Primary Actions: GOLD 'PLAY PLAYLIST' + OUTLINE 'OPEN PLAYLIST' */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onPlay(playlist);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FFD700] to-[#E5A900] px-4 py-2.5 text-xs font-black tracking-wider text-black shadow-[0_0_20px_rgba(255,215,0,0.35)] transition hover:brightness-105 active:scale-[0.98]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>PLAY PLAYLIST</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpen(playlist);
                }}
                className="min-h-[44px] w-full rounded-full border border-[#F5BE3F]/75 bg-black px-4 py-2.5 text-xs font-extrabold tracking-wider text-[#F5BE3F] transition hover:bg-[#F5BE3F]/15 active:scale-[0.98]"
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
                  className="min-h-[40px] w-full rounded-full border border-white/15 bg-transparent px-4 py-2 text-xs font-bold tracking-wider text-white/65 transition hover:border-red-500/60 hover:text-red-400"
                >
                  DELETE PLAYLIST
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
