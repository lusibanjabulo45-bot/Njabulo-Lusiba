import {Bell, Clock, Eye, Heart, Lock, Play, Sparkles, User} from 'lucide-react';
import {useEffect, useRef, useState, type TouchEvent as ReactTouchEvent} from 'react';
import {formatSpacedCount} from '../data/socialSeed';
import type {SocialProfile, Song} from '../types/music';
import {
  formatCountdownCompact,
  formatRelativeTime,
  formatReleaseDateShort,
  resolveDisplayGenre,
  type BoostRecord,
  type ComingSoonItem,
} from '../utils/monetizationStore';
import {CoverArtwork} from './CoverArtwork';
import {SIBATUNE_FEATHER_TRANSPARENT} from './PremiumALogo';

const SLIDE_DURATION_MS = 4000;
const TICK_MS = 100;

interface LatestUpcomingCardsProps {
  newDrops: Song[];
  comingSoonItems: ComingSoonItem[];
  songPlaysMap: Record<string, number>;
  profilesMap: Record<string, SocialProfile>;
  likedIds: Set<string>;
  boostsMap: Record<string, BoostRecord>;
  notifyIds: Set<string>;
  nowMs?: number;
  onPlaySong: (song: Song) => void;
  onToggleLove: (song: Song) => void;
  onOpenComingSoon: (item: ComingSoonItem) => void;
  onToggleNotify: (item: ComingSoonItem) => void;
}

function findArtistAvatar(
  artistName: string,
  ownerUid: string | undefined,
  profilesMap: Record<string, SocialProfile>,
): string {
  if (ownerUid && profilesMap[ownerUid]?.photoUrl) {
    return profilesMap[ownerUid].photoUrl;
  }
  const clean = artistName.trim().toLowerCase().replace(/^@+/, '');
  for (const profile of Object.values(profilesMap)) {
    const u = (profile.username || '').trim().toLowerCase().replace(/^@+/, '');
    const d = (profile.displayName || '').trim().toLowerCase();
    if (profile.photoUrl && (u === clean || d === clean || (u && clean.includes(u)))) {
      return profile.photoUrl;
    }
  }
  return '';
}

function useAutoCarousel(count: number) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const swipedRef = useRef(false);

  const safeIndex = count > 0 ? index % count : 0;

  useEffect(() => {
    if (count <= 0) {
      setProgress(0);
      return;
    }
    if (paused) return;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (TICK_MS / SLIDE_DURATION_MS) * 100;
        if (next >= 100) {
          if (count > 1) {
            setIndex((i) => (i + 1) % count);
          }
          return 0;
        }
        return next;
      });
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [count, paused]);

  const goTo = (nextIdx: number) => {
    if (count <= 0) return;
    setIndex(((nextIdx % count) + count) % count);
    setProgress(0);
  };

  const onTouchStart = (e: ReactTouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    swipedRef.current = false;
    setPaused(true);
  };

  const onTouchEnd = (e: ReactTouchEvent) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null || e.changedTouches.length < 1 || count <= 1) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 36) {
      swipedRef.current = true;
      if (dx < 0) goTo(safeIndex + 1);
      else goTo(safeIndex - 1);
    }
  };

  return {
    index: safeIndex,
    progress,
    paused,
    setPaused,
    goTo,
    onTouchStart,
    onTouchEnd,
    wasSwipe: () => {
      const val = swipedRef.current;
      swipedRef.current = false;
      return val;
    },
  };
}

export function LatestUpcomingCards({
  newDrops,
  comingSoonItems,
  songPlaysMap,
  profilesMap,
  likedIds,
  boostsMap,
  notifyIds,
  onPlaySong,
  onToggleLove,
  onOpenComingSoon,
  onToggleNotify,
}: LatestUpcomingCardsProps) {
  const dropList = newDrops.slice(0, 5);
  const soonList = comingSoonItems.slice(0, 5);

  // Isolated countdown clock — never forces parent App.tsx to re-render
  const [localNowMs, setLocalNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (soonList.length === 0) return;
    const id = window.setInterval(() => setLocalNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [soonList.length]);

  // Preload live card covers for instant zero-flash rotation
  useEffect(() => {
    const urls = [
      ...dropList.map((s) => s.coverDataUrl),
      ...soonList.map((i) => i.coverDataUrl),
    ].filter((u): u is string => Boolean(u && u.trim()));
    for (const url of urls) {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    }
  }, [dropList, soonList]);

  const left = useAutoCarousel(dropList.length);
  const right = useAutoCarousel(soonList.length);

  if (dropList.length === 0 && soonList.length === 0) return null;

  const activeDrop = dropList[left.index];
  const activeSoon = soonList[right.index];

  const activeDropBoosted = Boolean(
    activeDrop && boostsMap[activeDrop.id] && boostsMap[activeDrop.id].boostedUntilMs > localNowMs,
  );
  const activeDropLiked = activeDrop ? likedIds.has(activeDrop.id) : false;
  const activeDropPlays = activeDrop ? songPlaysMap[activeDrop.id] ?? 0 : 0;
  const activeDropAvatar = activeDrop
    ? findArtistAvatar(activeDrop.artist, activeDrop.uploaderUid, profilesMap)
    : '';
  const activeDropGenre = activeDrop ? resolveDisplayGenre(activeDrop.genre) : '';

  const activeSoonNotified = activeSoon ? notifyIds.has(activeSoon.id) : false;
  const activeSoonWaiting = activeSoon
    ? activeSoon.baseWaiting + (activeSoonNotified ? 1 : 0)
    : 0;
  const activeSoonAvatar = activeSoon
    ? findArtistAvatar(activeSoon.artist, undefined, profilesMap)
    : '';
  const activeSoonGenre = activeSoon ? resolveDisplayGenre(activeSoon.genre) : '';

  return (
    <section aria-label="Latest and Upcoming" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-numbers text-[18px] font-extrabold tracking-tight text-white">
          Latest &amp; Upcoming
        </h2>
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFC107]">
          Live
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* LEFT CARD: NEW DROPS (or clean feather empty state when no real songs uploaded) */}
        {activeDrop ? (
          <div className="flex min-w-0 flex-col">
            <div
              onTouchStart={left.onTouchStart}
              onTouchEnd={left.onTouchEnd}
              onTouchCancel={() => left.setPaused(false)}
              onMouseEnter={() => left.setPaused(true)}
              onMouseLeave={() => left.setPaused(false)}
              className="group relative aspect-[4/5] w-full overflow-hidden rounded-[20px] border border-[#FFC107]/30 bg-[#0B0B0B]"
            >
              <button
                type="button"
                onClick={() => {
                  if (left.wasSwipe()) return;
                  onPlaySong(activeDrop);
                }}
                aria-label={`Play new drop ${activeDrop.title}`}
                className="relative block h-full w-full text-left"
              >
                <CoverArtwork
                  key={activeDrop.id}
                  coverDataUrl={activeDrop.coverDataUrl}
                  alt={activeDrop.title}
                  priority
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/85"
                />
              </button>

              {/* (1) Thin gold story progress bar at top of cover */}
              <div className="pointer-events-none absolute inset-x-2.5 top-2 z-20 flex gap-1">
                {dropList.map((s, idx) => {
                  const pct = idx < left.index ? 100 : idx === left.index ? left.progress : 0;
                  return (
                    <div
                      key={s.id}
                      className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/25"
                    >
                      <div className="h-full rounded-full bg-[#FFC107]" style={{width: `${pct}%`}} />
                    </div>
                  );
                })}
              </div>

              {/* Top Row: Badge + Time Pill + (4) Quick Glass Heart */}
              <div className="pointer-events-none absolute inset-x-2.5 top-4 z-20 flex items-start justify-between gap-1">
                <div className="flex flex-col items-start gap-1">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#FFC107]/45 bg-black/75 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.09em] text-[#FFC107] backdrop-blur-md">
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>{activeDropBoosted ? 'Boosted' : 'New Drop'}</span>
                  </span>
                  <span className="rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-semibold text-white/90 backdrop-blur-md">
                    {formatRelativeTime(activeDrop.addedAt, localNowMs)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLove(activeDrop);
                  }}
                  aria-label={activeDropLiked ? 'Remove from liked' : 'Save new drop'}
                  className="pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md transition active:scale-90"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      activeDropLiked ? 'fill-[#FFC107] text-[#FFC107]' : 'text-white'
                    }`}
                  />
                </button>
              </div>

              {/* Bottom Row: (6) Genre pill (never "Album") + Gold Play button */}
              <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex items-end justify-between gap-2">
                {activeDropGenre ? (
                  <span className="max-w-[65%] truncate rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">
                    {activeDropGenre}
                  </span>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlaySong(activeDrop);
                  }}
                  aria-label={`Play ${activeDrop.title}`}
                  className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFC107] text-black transition hover:bg-[#FFD038] active:scale-90"
                >
                  <Play className="ml-0.5 h-4 w-4 fill-black" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onPlaySong(activeDrop)}
              className="mt-2.5 min-w-0 text-left"
            >
              <p className="font-numbers truncate text-[15px] font-bold leading-snug text-white">
                {activeDrop.title}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#FFC107] bg-[#141414]">
                  {activeDropAvatar ? (
                    <img
                      src={activeDropAvatar}
                      alt={activeDrop.artist}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <User className="h-3 w-3 text-[#FFC107]" />
                  )}
                </span>
                <span className="truncate text-[12px] font-medium text-[#A1A1AA]">
                  {activeDrop.artist}
                </span>
              </div>
              <p className="font-numbers mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#8E8E93]">
                <Play className="h-2.5 w-2.5 fill-[#FFC107] text-[#FFC107]" />
                <span>{formatSpacedCount(activeDropPlays)} plays</span>
              </p>
            </button>

            {dropList.length > 1 && (
              <div className="mt-2 flex items-center justify-center gap-1.5">
                {dropList.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => left.goTo(idx)}
                    aria-label={`Show new drop ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === left.index ? 'w-4 bg-[#FFC107]' : 'w-1.5 bg-white/25'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-w-0 flex-col">
            <div className="relative flex aspect-[4/5] w-full flex-col items-center justify-center overflow-hidden rounded-[20px] border border-[#FFC107]/25 bg-[#0A0A0A] p-4 text-center">
              <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-[#FFC107]/35 bg-black/80 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.09em] text-[#FFC107]">
                <Sparkles className="h-2.5 w-2.5" />
                <span>New Drop</span>
              </span>
              <img
                src={SIBATUNE_FEATHER_TRANSPARENT}
                alt="SibaTune"
                className="h-14 w-14 object-contain opacity-90"
              />
              <p className="font-numbers mt-3 text-[14px] font-bold text-white">
                No songs yet
              </p>
              <p className="mt-1 text-[11px] text-[#8E8E93]">
                New uploads appear here
              </p>
            </div>
          </div>
        )}

        {/* RIGHT CARD: COMING SOON (MAKHEDAMA & upcoming untouched) */}
        {activeSoon && (
          <div className="flex min-w-0 flex-col">
            <div
              onTouchStart={right.onTouchStart}
              onTouchEnd={right.onTouchEnd}
              onTouchCancel={() => right.setPaused(false)}
              onMouseEnter={() => right.setPaused(true)}
              onMouseLeave={() => right.setPaused(false)}
              className="group relative aspect-[4/5] w-full overflow-hidden rounded-[20px] border border-[#FFC107]/30 bg-[#0B0B0B]"
            >
              <button
                type="button"
                onClick={() => {
                  if (right.wasSwipe()) return;
                  onOpenComingSoon(activeSoon);
                }}
                aria-label={`Preview upcoming ${activeSoon.title}`}
                className="relative block h-full w-full text-left"
              >
                <CoverArtwork
                  key={activeSoon.id}
                  coverDataUrl={activeSoon.coverDataUrl}
                  alt={activeSoon.title}
                  priority
                  className="h-full w-full object-cover brightness-[0.58] transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/25 to-black/90"
                />
              </button>

              {/* (1) Thin gold story progress bar at top of cover */}
              <div className="pointer-events-none absolute inset-x-2.5 top-2 z-20 flex gap-1">
                {soonList.map((item, idx) => {
                  const pct = idx < right.index ? 100 : idx === right.index ? right.progress : 0;
                  return (
                    <div
                      key={item.id}
                      className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/25"
                    >
                      <div className="h-full rounded-full bg-[#FFC107]" style={{width: `${pct}%`}} />
                    </div>
                  );
                })}
              </div>

              <div className="pointer-events-none absolute inset-x-2.5 top-4 z-20 flex items-start justify-between gap-1">
                <div className="flex flex-col items-start gap-1">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#FFC107]/45 bg-black/75 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.09em] text-[#FFC107] backdrop-blur-md">
                    <Clock className="h-2.5 w-2.5" />
                    <span>Coming Soon</span>
                  </span>
                  <span className="rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-semibold text-white/90 backdrop-blur-md">
                    {formatReleaseDateShort(activeSoon.releaseAtMs)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleNotify(activeSoon);
                  }}
                  aria-label={activeSoonNotified ? 'Disable release reminder' : 'Notify me'}
                  className={`pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border backdrop-blur-md transition active:scale-90 ${
                    activeSoonNotified
                      ? 'border-[#FFC107] bg-[#FFC107] text-black'
                      : 'border-white/20 bg-black/65 text-[#FFC107]'
                  }`}
                >
                  <Bell className={`h-4 w-4 ${activeSoonNotified ? 'fill-black' : ''}`} />
                </button>
              </div>

              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#FFC107]/50 bg-black/65 text-[#FFC107] backdrop-blur-md">
                  <Lock className="h-5 w-5" />
                </span>
              </div>

              <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex flex-col items-start gap-1.5">
                <span className="font-numbers inline-flex w-full items-center justify-center rounded-full border border-[#FFC107]/45 bg-black/75 px-2 py-1 text-[10px] font-extrabold tracking-wide text-[#FFC107] backdrop-blur-md">
                  {formatCountdownCompact(activeSoon.releaseAtMs, localNowMs)}
                </span>
                {activeSoonGenre && (
                  <span className="max-w-full truncate rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">
                    {activeSoonGenre}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenComingSoon(activeSoon)}
              className="mt-2.5 min-w-0 text-left"
            >
              <p className="font-numbers truncate text-[15px] font-bold leading-snug text-white">
                {activeSoon.title}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#FFC107] bg-[#141414]">
                  {activeSoonAvatar ? (
                    <img
                      src={activeSoonAvatar}
                      alt={activeSoon.artist}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <User className="h-3 w-3 text-[#FFC107]" />
                  )}
                </span>
                <span className="truncate text-[12px] font-medium text-[#A1A1AA]">
                  {activeSoon.artist}
                </span>
              </div>
              <p className="font-numbers mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#8E8E93]">
                <Eye className="h-3 w-3 text-[#FFC107]" />
                <span>{formatSpacedCount(activeSoonWaiting)} waiting</span>
              </p>
            </button>

            {soonList.length > 1 && (
              <div className="mt-2 flex items-center justify-center gap-1.5">
                {soonList.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => right.goTo(idx)}
                    aria-label={`Show upcoming ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === right.index ? 'w-4 bg-[#FFC107]' : 'w-1.5 bg-white/25'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
