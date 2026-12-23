import {ChevronLeft, ChevronRight, Flame, Lock, Play, Sparkles} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {formatCompactCount} from '../data/socialSeed';
import type {Song} from '../types/music';
import {CoverArtwork} from './CoverArtwork';

interface LastPlayedInfo {
  songId: string;
  positionSec: number;
  durationSec: number;
  updatedAt: number;
}

interface HomeLiveVibesProps {
  songs: Song[];
  songPlaysMap: Record<string, number>;
  lastPlayed: LastPlayedInfo | null;
  currentSongId: string | null;
  isPlaying: boolean;
  nowMs: number;
  onPlaySong: (song: Song) => void;
  onOpenComingSoon: () => void;
  onOpenCharts: () => void;
}

const RELEASE_KEY = 'aybullo_makhedama_release_ts_v1';
const FALLBACK_OFFSET_MS = ((68 * 24 + 12) * 3600 + 34 * 60 + 20) * 1000;

function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  return `${days}d ${hours}h ${mins}m`;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function HomeLiveVibes({
  songs,
  songPlaysMap,
  lastPlayed,
  currentSongId,
  isPlaying,
  nowMs,
  onPlaySong,
  onOpenComingSoon,
  onOpenCharts,
}: HomeLiveVibesProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [releaseTargetMs] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(RELEASE_KEY));
      if (Number.isFinite(saved) && saved > Date.now() - 86400000) return saved;
    } catch {
      // ignore storage errors
    }
    const next = Date.now() + FALLBACK_OFFSET_MS;
    try {
      localStorage.setItem(RELEASE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
    return next;
  });

  const playableSongs = useMemo(
    () => songs.filter((s) => s.kind !== 'beat'),
    [songs],
  );

  const trendingSongs = useMemo(() => {
    return [...playableSongs]
      .sort((a, b) => (songPlaysMap[b.id] ?? 0) - (songPlaysMap[a.id] ?? 0))
      .slice(0, 10);
  }, [playableSongs, songPlaysMap]);

  const freshDrops = useMemo(() => {
    return [...playableSongs]
      .sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0))
      .slice(0, 10);
  }, [playableSongs]);

  const continueSong = useMemo(() => {
    if (lastPlayed) {
      const found = playableSongs.find((s) => s.id === lastPlayed.songId);
      if (found) return found;
    }
    if (currentSongId) {
      const found = playableSongs.find((s) => s.id === currentSongId);
      if (found) return found;
    }
    return null;
  }, [lastPlayed, currentSongId, playableSongs]);

  const seedSong = useMemo(() => {
    return continueSong ?? trendingSongs[0] ?? freshDrops[0] ?? null;
  }, [continueSong, trendingSongs, freshDrops]);

  const becauseYouListened = useMemo(() => {
    if (!seedSong) return [];
    const targetGenre = (seedSong.genre || '').trim().toLowerCase();
    const others = playableSongs.filter((s) => s.id !== seedSong.id);
    const sameGenre = targetGenre
      ? others.filter((s) => (s.genre || '').trim().toLowerCase() === targetGenre)
      : [];
    const sameArtist = others.filter(
      (s) => s.artist.toLowerCase() === seedSong.artist.toLowerCase(),
    );
    const pool = [...sameGenre, ...sameArtist, ...trendingSongs];
    const seen = new Set<string>([seedSong.id]);
    const out: Song[] = [];
    for (const s of pool) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      out.push(s);
      if (out.length >= 10) break;
    }
    return out;
  }, [seedSong, playableSongs, trendingSongs]);

  const countdownLabel = formatCountdown(releaseTargetMs, nowMs);
  const topTrending = trendingSongs[0] ?? null;
  const newestDrop = freshDrops[0] ?? null;

  const slides = useMemo(
    () => [
      {
        id: 'trending',
        badge: 'TRENDING',
        title: topTrending ? topTrending.title : 'Top SibaTune Charts',
        subtitle: topTrending
          ? `${topTrending.artist} · ${formatCompactCount(songPlaysMap[topTrending.id] ?? 0)} plays`
          : 'Live streams climbing in Mbombela',
        cta: 'PLAY NOW',
        cover: topTrending?.coverDataUrl,
        onAction: () => {
          if (topTrending) onPlaySong(topTrending);
          else onOpenCharts();
        },
        icon: Flame,
      },
      {
        id: 'new-drops',
        badge: 'NEW DROPS',
        title: newestDrop ? newestDrop.title : 'Fresh Uploads This Week',
        subtitle: newestDrop
          ? `${newestDrop.artist} · Just dropped on SibaTune`
          : 'Tap to discover the latest tracks',
        cta: 'LISTEN',
        cover: newestDrop?.coverDataUrl,
        onAction: () => {
          if (newestDrop) onPlaySong(newestDrop);
          else onOpenCharts();
        },
        icon: Sparkles,
      },
      {
        id: 'coming-soon',
        badge: 'COMING SOON',
        title: 'Exclusive Upcoming Drop',
        subtitle: `Unlocks in ${countdownLabel}`,
        cta: 'PREVIEW',
        cover: '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg',
        onAction: onOpenComingSoon,
        icon: Lock,
      },
    ],
    [topTrending, newestDrop, songPlaysMap, countdownLabel, onPlaySong, onOpenCharts, onOpenComingSoon],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const activeSlide = slides[slideIdx % slides.length];
  const SlideIcon = activeSlide.icon;

  const progressPct =
    continueSong && lastPlayed && lastPlayed.songId === continueSong.id && lastPlayed.durationSec > 0
      ? Math.min(100, Math.max(4, (lastPlayed.positionSec / lastPlayed.durationSec) * 100))
      : continueSong
        ? 12
        : 0;

  return (
    <div className="space-y-5">
      {/* 1. Auto-sliding Banner Carousel (4s interval) */}
      <div className="relative overflow-hidden rounded-2xl border border-[#FFD700]/35 bg-gradient-to-br from-[#1C1404] via-[#0D0B06] to-[#000000] p-4 shadow-[0_0_24px_rgba(255,215,0,0.14)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#FFD700]/15 blur-3xl"
        />

        <div className="relative flex items-center gap-3.5">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#FFD700]/45 bg-black shadow-[0_0_16px_rgba(255,215,0,0.18)]">
            {activeSlide.cover ? (
              <CoverArtwork
                coverDataUrl={activeSlide.cover}
                alt={activeSlide.title}
                watermarkSize="xs"
                className="h-full w-full"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#141006] text-[#FFD700]">
                <SlideIcon className="h-7 w-7" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD700]/50 bg-[#FFD700]/15 px-2.5 py-0.5 text-[10px] font-black tracking-[0.14em] text-[#FFD700]">
              <SlideIcon className="h-3 w-3" />
              {activeSlide.badge}
            </span>
            <h2 className="mt-1.5 truncate text-base font-black text-white">
              {activeSlide.title}
            </h2>
            <p className="mt-0.5 truncate text-xs font-medium text-white/70">
              {activeSlide.subtitle}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={activeSlide.onAction}
                className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FFD700] to-[#D49818] px-3.5 py-1 text-[11px] font-black tracking-wider text-black shadow-[0_0_14px_rgba(255,215,0,0.35)] transition active:scale-95"
              >
                <Play className="h-3 w-3 fill-current" />
                {activeSlide.cta}
              </button>
              {activeSlide.id === 'coming-soon' && (
                <span className="font-mono-tabular text-[11px] font-extrabold text-[#FFD700]">
                  {countdownLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Dots + manual prev/next */}
        <div className="relative mt-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Show ${s.badge} banner`}
                onClick={() => setSlideIdx(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === slideIdx
                    ? 'w-6 bg-[#FFD700] shadow-[0_0_8px_rgba(255,215,0,0.65)]'
                    : 'w-2 bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous banner"
              onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/75 transition hover:border-[#FFD700]/60 hover:text-[#FFD700]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next banner"
              onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/75 transition hover:border-[#FFD700]/60 hover:text-[#FFD700]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Continue Listening */}
      {continueSong && (
        <section aria-label="Continue Listening">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[17px] font-extrabold tracking-tight text-white">
              Continue Listening
            </h3>
            {lastPlayed && lastPlayed.songId === continueSong.id && lastPlayed.durationSec > 0 && (
              <span className="font-mono-tabular text-[11px] font-semibold text-[#FFD700]">
                {formatClock(lastPlayed.positionSec)} / {formatClock(lastPlayed.durationSec)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onPlaySong(continueSong)}
            className="flex w-full items-center gap-3 rounded-2xl border border-[#FFD700]/30 bg-[#100E09] p-3 text-left transition hover:border-[#FFD700]"
          >
            <CoverArtwork
              coverDataUrl={continueSong.coverDataUrl}
              alt={continueSong.title}
              watermarkSize="xs"
              className="h-14 w-14 shrink-0 rounded-xl border border-[#FFD700]/35"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-white">{continueSong.title}</p>
              <p className="mt-0.5 truncate text-xs text-white/65">{continueSong.artist}</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  style={{width: `${progressPct}%`}}
                  className="h-full rounded-full bg-gradient-to-r from-[#D49818] to-[#FFD700] shadow-[0_0_8px_rgba(255,215,0,0.45)]"
                />
              </div>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFD700] to-[#D49818] text-black shadow-[0_0_14px_rgba(255,215,0,0.35)]">
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </span>
          </button>
        </section>
      )}

      {/* 3. Trending Now in Mbombela */}
      {trendingSongs.length > 0 && (
        <section aria-label="Trending Now in Mbombela">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[17px] font-extrabold tracking-tight text-white">
              Trending Now in Mbombela
            </h3>
            <button
              type="button"
              onClick={onOpenCharts}
              className="text-xs font-bold text-[#FFD700] hover:underline"
            >
              See all
            </button>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {trendingSongs.map((song, idx) => {
              const active = currentSongId === song.id && isPlaying;
              return (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => onPlaySong(song)}
                  className="group w-[138px] shrink-0 text-left"
                >
                  <div className="relative h-[138px] w-[138px] overflow-hidden rounded-2xl border border-[#FFD700]/25 bg-[#121212] transition group-hover:border-[#FFD700]">
                    <CoverArtwork
                      coverDataUrl={song.coverDataUrl}
                      alt={song.title}
                      watermarkSize="xs"
                      className="h-full w-full"
                    />
                    <span className="absolute left-2 top-2 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-black text-[#FFD700] border border-[#FFD700]/45">
                      #{idx + 1}
                    </span>
                    <span
                      className={`absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#FFD700] text-black shadow-[0_0_12px_rgba(255,215,0,0.45)] transition ${
                        active ? 'opacity-100 scale-105' : 'opacity-90 group-hover:scale-105'
                      }`}
                    >
                      <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                    </span>
                  </div>
                  <p className="mt-2 truncate text-[13px] font-extrabold text-white">{song.title}</p>
                  <p className="truncate text-[11px] text-white/60">
                    {song.artist} · {formatCompactCount(songPlaysMap[song.id] ?? 0)}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Fresh Drops This Week */}
      {freshDrops.length > 0 && (
        <section aria-label="Fresh Drops This Week">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[17px] font-extrabold tracking-tight text-white">
              Fresh Drops This Week
            </h3>
            <span className="rounded-full border border-[#FFD700]/45 bg-[#FFD700]/15 px-2 py-0.5 text-[10px] font-black tracking-wider text-[#FFD700]">
              NEW
            </span>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {freshDrops.map((song) => (
              <button
                key={song.id}
                type="button"
                onClick={() => onPlaySong(song)}
                className="group w-[132px] shrink-0 text-left"
              >
                <div className="relative h-[132px] w-[132px] overflow-hidden rounded-2xl border border-white/15 bg-[#121212] transition group-hover:border-[#FFD700]">
                  <CoverArtwork
                    coverDataUrl={song.coverDataUrl}
                    alt={song.title}
                    watermarkSize="xs"
                    className="h-full w-full"
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-gradient-to-r from-[#FFD700] to-[#D49818] px-2 py-0.5 text-[9px] font-black tracking-wider text-black">
                    NEW
                  </span>
                </div>
                <p className="mt-2 truncate text-[13px] font-bold text-white">{song.title}</p>
                <p className="truncate text-[11px] text-white/60">{song.artist}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 5. Because You Listened To [Dynamic Song Title] */}
      {seedSong && becauseYouListened.length > 0 && (
        <section aria-label={`Because You Listened To ${seedSong.title}`}>
          <div className="mb-2.5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FFD700]">
              Because You Listened To
            </p>
            <h3 className="truncate text-[17px] font-extrabold tracking-tight text-white">
              {seedSong.title}
            </h3>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {becauseYouListened.map((song) => (
              <button
                key={song.id}
                type="button"
                onClick={() => onPlaySong(song)}
                className="group w-[130px] shrink-0 rounded-2xl border border-white/10 bg-[#0D0D0D] p-2 text-left transition hover:border-[#FFD700]/60"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-black">
                  <CoverArtwork
                    coverDataUrl={song.coverDataUrl}
                    alt={song.title}
                    watermarkSize="xs"
                    className="h-full w-full"
                  />
                </div>
                <p className="mt-2 truncate text-xs font-extrabold text-white">{song.title}</p>
                <p className="truncate text-[10px] text-white/60">{song.artist}</p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
