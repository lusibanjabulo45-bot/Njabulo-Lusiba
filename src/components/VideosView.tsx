import {Film, Play} from 'lucide-react';
import type {VideoItem} from '../types/music';

interface VideosViewProps {
  videos: VideoItem[];
  onAddVideoClick: () => void;
  onOpenVideo: (video: VideoItem) => void;
  onDeleteVideo: (id: string) => void;
}

export function getYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function VideosView({videos, onAddVideoClick, onOpenVideo, onDeleteVideo}: VideosViewProps) {
  return (
    <section
      aria-label="Videos"
      className="rounded-2xl border border-white/10 bg-[#0D0D0D] p-4 sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-wide text-white">
            SibaTune <span className="text-[#F5BE3F]">VIDEOS</span>
          </h2>
          <p className="mt-0.5 text-xs text-white/60">
            {videos.length} {videos.length === 1 ? 'Video' : 'Videos'}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddVideoClick}
          className="min-h-[40px] whitespace-nowrap shrink-0 rounded-lg bg-[#F5BE3F] px-4 py-1.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow transition hover:bg-[#FFD05B]"
        >
          ADD VIDEO
        </button>
      </div>

      {videos.length === 0 ? (
        <div className="rounded-xl border border-white/15 bg-black p-8 text-center">
          <p className="text-sm font-bold text-white">No video links added yet.</p>
          <p className="mt-1.5 text-xs text-white/60">
            Tap ADD VIDEO or the gold + button to add your music videos or live sets.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {videos.map((video, index) => {
            const ytEmbed = getYouTubeEmbedUrl(video.url);
            const isDirectMp4 = /\.(mp4|webm|mov)(\?.*)?$/i.test(video.url);

            return (
              <article
                key={video.id}
                className="rounded-xl border border-white/15 bg-black p-4 transition hover:border-[#F5BE3F]/45"
              >
                <button
                  type="button"
                  onClick={() => onOpenVideo(video)}
                  className="flex w-full items-start justify-between gap-3 text-left"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#F5BE3F]/30 bg-[#14110A] text-[#F5BE3F]">
                      <Film className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-white">{video.title}</h3>
                      <p className="mt-0.5 truncate text-xs text-[#F5BE3F]">
                        {video.artist || 'AYBULLO'}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular shrink-0 text-sm font-bold text-[#F5BE3F]">
                    {(index + 1).toString().padStart(2, '0')}
                  </span>
                </button>

                {ytEmbed && (
                  <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg border border-white/15 bg-black">
                    <iframe
                      src={ytEmbed}
                      title={video.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full"
                    />
                  </div>
                )}

                {!ytEmbed && isDirectMp4 && (
                  <div className="mt-3 overflow-hidden rounded-lg border border-white/15 bg-black">
                    <video src={video.url} controls playsInline className="w-full" />
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenVideo(video)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F5BE3F] px-4 py-1.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
                  >
                    <Play className="h-3.5 w-3.5 fill-black" />
                    <span>WATCH / OPEN</span>
                  </button>
                  {!video.isCatalogFeatured && (
                    <button
                      type="button"
                      onClick={() => onDeleteVideo(video.id)}
                      className="ml-auto min-h-[40px] whitespace-nowrap rounded-lg border border-[#F5BE3F]/80 bg-black px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                    >
                      DELETE
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
