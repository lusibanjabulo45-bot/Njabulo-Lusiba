import {
  Bell,
  Check,
  Clock,
  Crown,
  Eye,
  EyeOff,
  Headphones,
  Heart,
  Lock,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Trash2,
  User,
} from 'lucide-react';
import {useEffect, useRef, useState, type TouchEvent as ReactTouchEvent} from 'react';
import type {SocialProfile, Song} from '../types/music';
import {
  formatCountdownCompact,
  formatReleaseDateShort,
  resolveDisplayGenre,
  type BoostRecord,
  type ComingSoonItem,
} from '../utils/monetizationStore';
import {
  extractSongProvince,
  formatPlaysLabel,
  formatWaitingLabel,
} from '../utils/sibaRules';
import {AudiobookCover} from './AudiobookCover';
import {CoverArtwork} from './CoverArtwork';
import {PlayingEqualizer} from './PlayingEqualizer';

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

function formatTotalDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const totalMins = Math.max(1, Math.round(sec / 60));
  if (totalMins < 60) return `${totalMins} min`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// ---------------------------------------------------------------------------
// 1. Hero #1 New Drop — rotates every 5 seconds, swipeable, pure #161616 luxury
// ---------------------------------------------------------------------------
interface HeroNewDropCarouselProps {
  items: Song[];
  songPlaysMap: Record<string, number>;
  profilesMap: Record<string, SocialProfile>;
  currentSongId: string | null;
  isPlaying: boolean;
  onPlaySong: (song: Song) => void;
}

export function HeroNewDropCarousel({
  items,
  songPlaysMap,
  profilesMap,
  currentSongId,
  isPlaying,
  onPlaySong,
}: HeroNewDropCarouselProps) {
  const list = items.slice(0, 6);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const swipedRef = useRef(false);

  const safeIndex = list.length > 0 ? index % list.length : 0;

  useEffect(() => {
    if (list.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % list.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [list.length, paused]);

  const active = list[safeIndex];
  if (!active) return null;

  const isTrackPlaying = currentSongId === active.id && isPlaying;
  const genre = resolveDisplayGenre(active.genre);
  const province = extractSongProvince(active, profilesMap);
  const plays = songPlaysMap[active.id] ?? 0;

  const handleTouchStart = (e: ReactTouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    swipedRef.current = false;
    setPaused(true);
  };

  const handleTouchEnd = (e: ReactTouchEvent) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null || e.changedTouches.length < 1 || list.length <= 1) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 36) {
      swipedRef.current = true;
      setIndex((prev) => (dx < 0 ? (prev + 1) % list.length : (prev - 1 + list.length) % list.length));
    }
  };

  return (
    <section aria-label="Featured New Drop" className="space-y-3">
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => setPaused(false)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onClick={() => {
          if (swipedRef.current) {
            swipedRef.current = false;
            return;
          }
          onPlaySong(active);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPlaySong(active);
          }
        }}
        className="group relative flex w-full cursor-pointer items-center gap-[14px] overflow-hidden rounded-[16px] bg-[#161616] p-4 transition active:scale-[0.99]"
      >
        {/* Square cover (same aspect everywhere for music) */}
        <div className="relative h-[120px] w-[120px] shrink-0 overflow-hidden rounded-[16px] bg-[#0A0A0A]">
          <CoverArtwork
            coverDataUrl={active.coverDataUrl}
            alt={active.title}
            priority
            watermarkSize="sm"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        {/* Clean details */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 self-stretch py-0.5">
          <div className="min-w-0">
            <span className="siba-gold-gradient inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
              New Drop
            </span>

            <div className="mt-2 flex items-center gap-1.5">
              <h2 className="truncate text-[20px] font-bold leading-tight tracking-tight text-white">
                {active.title}
              </h2>
              <PlayingEqualizer isPlaying={isTrackPlaying} />
            </div>

            <p className="mt-1 truncate text-[13px] font-normal text-[#9E9EA6]">
              {active.artist}
              {province ? ` · ${province}` : genre ? ` · ${genre}` : ''}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="font-numbers text-[12px] font-normal text-[#8E8E93] tabular-nums">
              {formatPlaysLabel(plays)}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlaySong(active);
              }}
              aria-label={`Play ${active.title}`}
              className="siba-gold-gradient inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-[13px] font-bold text-black transition active:scale-95"
            >
              {isTrackPlaying ? (
                <Pause className="h-5 w-5 fill-black" strokeWidth={1.75} />
              ) : (
                <Play className="h-5 w-5 fill-black" strokeWidth={1.75} />
              )}
              <span>{isTrackPlaying ? 'Pause' : 'Play'}</span>
            </button>
          </div>
        </div>
      </div>

      {list.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {list.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`Show featured drop ${idx + 1}: ${s.title}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === safeIndex ? 'siba-gold-gradient w-5' : 'w-1.5 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 2. Latest & Upcoming — ONE mixed horizontal swipe row, square covers
// ---------------------------------------------------------------------------
type MixedDropEntry =
  | {kind: 'drop'; id: string; song: Song}
  | {kind: 'soon'; id: string; item: ComingSoonItem};

interface MixedLatestUpcomingRowProps {
  newDrops: Song[];
  comingSoonItems: ComingSoonItem[];
  songPlaysMap: Record<string, number>;
  profilesMap: Record<string, SocialProfile>;
  likedIds: Set<string>;
  boostsMap: Record<string, BoostRecord>;
  notifyIds: Set<string>;
  currentSongId: string | null;
  isPlaying: boolean;
  onSeeAll?: () => void;
  onPlaySong: (song: Song) => void;
  onToggleLove: (song: Song) => void;
  onOpenComingSoon: (item: ComingSoonItem) => void;
  onToggleNotify: (item: ComingSoonItem) => void;
}

export function MixedLatestUpcomingRow({
  newDrops,
  comingSoonItems,
  songPlaysMap,
  profilesMap,
  likedIds,
  boostsMap,
  notifyIds,
  currentSongId,
  isPlaying,
  onSeeAll,
  onPlaySong,
  onToggleLove,
  onOpenComingSoon,
  onToggleNotify,
}: MixedLatestUpcomingRowProps) {
  const [localNowMs, setLocalNowMs] = useState(() => Date.now());
  const hasSoon = comingSoonItems.length > 0;
  useEffect(() => {
    if (!hasSoon) return;
    const id = window.setInterval(() => setLocalNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasSoon]);

  const entries: MixedDropEntry[] = [];
  const drops = newDrops.slice(0, 8);
  const soons = comingSoonItems.slice(0, 6);
  const maxLen = Math.max(drops.length, soons.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < drops.length) {
      entries.push({kind: 'drop', id: `drop-${drops[i].id}`, song: drops[i]});
    }
    if (i < soons.length) {
      entries.push({kind: 'soon', id: `soon-${soons[i].id}`, item: soons[i]});
    }
  }

  return (
    <section aria-label="Latest and Upcoming" className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
          Latest &amp; Upcoming
        </h2>
        {onSeeAll && (
          <button
            type="button"
            onClick={onSeeAll}
            className="shrink-0 text-[13px] font-medium text-[#9E9EA6] transition hover:text-white"
          >
            See all
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="rounded-[16px] bg-[#161616] p-5 text-center">
          <p className="text-[15px] font-semibold text-white">No drops yet</p>
          <p className="mt-1 text-[13px] text-[#9E9EA6]">
            New releases and upcoming countdowns appear here.
          </p>
        </div>
      ) : (
        <div className="flex snap-x snap-mandatory gap-[14px] overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {entries.map((entry) => {
            if (entry.kind === 'drop') {
              const song = entry.song;
              const isLiked = likedIds.has(song.id);
              const plays = songPlaysMap[song.id] ?? 0;
              const avatar = findArtistAvatar(song.artist, song.uploaderUid, profilesMap);
              const genre = resolveDisplayGenre(song.genre);
              const isBoosted = Boolean(
                boostsMap[song.id] && boostsMap[song.id].boostedUntilMs > localNowMs,
              );
              const isTrackPlaying = currentSongId === song.id && isPlaying;

              return (
                <article
                  key={entry.id}
                  className="flex w-[164px] shrink-0 snap-start flex-col"
                >
                  <div className="group relative aspect-square w-full overflow-hidden rounded-[16px] bg-[#161616]">
                    <button
                      type="button"
                      onClick={() => onPlaySong(song)}
                      aria-label={`Play ${song.title}`}
                      className="relative block h-full w-full text-left"
                    >
                      <CoverArtwork
                        coverDataUrl={song.coverDataUrl}
                        alt={song.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75"
                      />
                    </button>

                    <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-1">
                      <span className="siba-gold-gradient inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-black">
                        {isBoosted ? 'Boosted' : 'New Drop'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLove(song);
                        }}
                        aria-label={isLiked ? 'Remove from liked' : 'Like song'}
                        className="pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition active:scale-90"
                      >
                        <Heart
                          className={`h-4 w-4 ${isLiked ? 'fill-white text-white' : 'text-white'}`}
                          strokeWidth={1.75}
                        />
                      </button>
                    </div>

                    <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 flex items-end justify-between gap-2">
                      {genre ? (
                        <span className="truncate rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                          {genre}
                        </span>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlaySong(song);
                        }}
                        aria-label={`Play ${song.title}`}
                        className="siba-gold-gradient pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-black transition active:scale-90"
                      >
                        {isTrackPlaying ? (
                          <Pause className="h-4 w-4 fill-black" strokeWidth={1.75} />
                        ) : (
                          <Play className="ml-0.5 h-4 w-4 fill-black" strokeWidth={1.75} />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPlaySong(song)}
                    className="mt-2.5 min-w-0 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[15px] font-semibold leading-snug text-white">
                        {song.title}
                      </p>
                      <PlayingEqualizer isPlaying={isTrackPlaying} />
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#161616]">
                        {avatar ? (
                          <img
                            src={avatar}
                            alt={song.artist}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <User className="h-3 w-3 text-[#8E8E93]" strokeWidth={1.75} />
                        )}
                      </span>
                      <span className="truncate text-[13px] font-normal text-[#9E9EA6]">
                        {song.artist}
                      </span>
                    </div>
                    <p className="font-numbers mt-0.5 text-[12px] font-normal text-[#8E8E93] tabular-nums">
                      {formatPlaysLabel(plays)}
                    </p>
                  </button>
                </article>
              );
            }

            // COMING SOON card — dark #161616, square, white/grey metadata
            const item = entry.item;
            const isNotified = notifyIds.has(item.id);
            const avatar = findArtistAvatar(item.artist, undefined, profilesMap);

            return (
              <article
                key={entry.id}
                className="flex w-[164px] shrink-0 snap-start flex-col"
              >
                <div className="group relative aspect-square w-full overflow-hidden rounded-[16px] bg-[#161616]">
                  <button
                    type="button"
                    onClick={() => onOpenComingSoon(item)}
                    aria-label={`Preview upcoming ${item.title}`}
                    className="relative block h-full w-full text-left"
                  >
                    <CoverArtwork
                      coverDataUrl={item.coverDataUrl}
                      alt={item.title}
                      className="h-full w-full object-cover brightness-[0.45] transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/85"
                    />
                  </button>

                  <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-1">
                    <span className="inline-flex items-center rounded-full bg-black/70 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                      Coming Soon
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleNotify(item);
                      }}
                      aria-label={isNotified ? 'Disable release reminder' : 'Notify me'}
                      className={`pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full backdrop-blur-sm transition active:scale-90 ${
                        isNotified ? 'bg-white text-black' : 'bg-black/60 text-white'
                      }`}
                    >
                      <Bell className={`h-4 w-4 ${isNotified ? 'fill-black' : ''}`} strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm">
                      <Lock className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                  </div>

                  <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20">
                    <span className="font-numbers inline-flex w-full items-center justify-center rounded-full bg-black/75 px-2 py-1 text-[11px] font-semibold text-white tabular-nums backdrop-blur-sm">
                      {formatCountdownCompact(item.releaseAtMs, localNowMs)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenComingSoon(item)}
                  className="mt-2.5 min-w-0 text-left"
                >
                  <p className="truncate text-[15px] font-semibold leading-snug text-white">
                    {item.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#161616]">
                      {avatar ? (
                        <img
                          src={avatar}
                          alt={item.artist}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <User className="h-3 w-3 text-[#8E8E93]" strokeWidth={1.75} />
                      )}
                    </span>
                    <span className="truncate text-[13px] font-normal text-[#9E9EA6]">
                      {item.artist}
                    </span>
                  </div>
                  <p className="font-numbers mt-0.5 text-[12px] font-normal text-[#8E8E93] tabular-nums">
                    {formatReleaseDateShort(item.releaseAtMs)} · {formatWaitingLabel(item.baseWaiting)}
                  </p>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 3. Audiobooks — ONE mixed horizontal swipe row, portrait covers, #161616
// ---------------------------------------------------------------------------
interface MixedAudiobooksSwipeRowProps {
  heading?: string;
  releasedAudiobooks: Song[];
  upcomingAudiobooks: ComingSoonItem[];
  notifiedIds: Set<string>;
  onSeeAll?: () => void;
  onOpenReleased: (book: Song) => void;
  onOpenUpcoming: (item: ComingSoonItem) => void;
  onToggleNotify: (item: ComingSoonItem) => void;
  canManageBook?: (book: Song) => boolean;
  onEditAudiobook?: (book: Song) => void;
  onToggleArchiveAudiobook?: (book: Song) => void;
  onRequestDeleteAudiobook?: (book: Song) => void;
}

export function MixedAudiobooksSwipeRow({
  heading = 'Audiobooks',
  releasedAudiobooks,
  upcomingAudiobooks,
  notifiedIds,
  onSeeAll,
  onOpenReleased,
  onOpenUpcoming,
  onToggleNotify,
  canManageBook,
  onEditAudiobook,
  onToggleArchiveAudiobook,
  onRequestDeleteAudiobook,
}: MixedAudiobooksSwipeRowProps) {
  const [localNowMs, setLocalNowMs] = useState(() => Date.now());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (upcomingAudiobooks.length === 0) return;
    const id = window.setInterval(() => setLocalNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [upcomingAudiobooks.length]);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = (event: MouseEvent) => {
      if (rowRef.current && !rowRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenuId]);

  if (releasedAudiobooks.length === 0 && upcomingAudiobooks.length === 0) {
    return null;
  }

  return (
    <section aria-label={heading} className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
          {heading}
        </h2>
        {onSeeAll && (
          <button
            type="button"
            onClick={onSeeAll}
            className="shrink-0 text-[13px] font-medium text-[#9E9EA6] transition hover:text-white"
          >
            See all
          </button>
        )}
      </div>

      <div
        ref={rowRef}
        className="flex snap-x snap-mandatory gap-[14px] overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {upcomingAudiobooks.map((item) => {
          const isNotified = notifiedIds.has(item.id);
          const isMakhedama =
            item.id === 'makhedama-album' ||
            item.title.trim().toUpperCase() === 'MAKHEDAMA';
          return (
            <article
              key={`up-${item.id}`}
              className="flex w-[148px] shrink-0 snap-start flex-col"
            >
              <button
                type="button"
                onClick={() => onOpenUpcoming(item)}
                className="relative aspect-[2/3] w-full overflow-hidden rounded-[16px] bg-[#161616] text-left transition active:scale-[0.98]"
              >
                <AudiobookCover
                  title={item.title}
                  author={item.artist}
                  coverDataUrl={isMakhedama ? undefined : item.coverDataUrl}
                  isMakhedama={isMakhedama}
                  isLocked
                  className="h-full w-full rounded-[16px] shadow-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/80"
                />
                <span className="font-numbers absolute inset-x-2.5 bottom-2.5 inline-flex items-center justify-center gap-1 rounded-full bg-black/75 px-2 py-1 text-[10px] font-semibold text-white tabular-nums backdrop-blur-sm">
                  <Clock className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                  <span>{formatCountdownCompact(item.releaseAtMs, localNowMs)}</span>
                </span>
              </button>

              <p className="mt-2.5 truncate text-[15px] font-semibold leading-snug text-white">
                {item.title}
              </p>
              <p className="mt-0.5 truncate text-[13px] font-normal text-[#9E9EA6]">
                {item.artist}
              </p>
              <button
                type="button"
                onClick={() => onToggleNotify(item)}
                className={`mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition active:scale-[0.97] ${
                  isNotified
                    ? 'bg-white text-black'
                    : 'bg-[#161616] text-white hover:bg-[#242424]'
                }`}
              >
                {isNotified ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Notified</span>
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Notify Me</span>
                  </>
                )}
              </button>
            </article>
          );
        })}

        {releasedAudiobooks.map((book) => {
          const chapterCount =
            book.chapters?.length || (book.title.toUpperCase() === 'MAKHEDAMA' ? 18 : 1);
          const totalTime = formatTotalDuration(book.durationSec);
          const isMakhedama =
            book.id === 'makhedama-album' ||
            book.title.trim().toUpperCase() === 'MAKHEDAMA';
          const metaLine = totalTime
            ? `${chapterCount} ${chapterCount === 1 ? 'Ch' : 'Chs'} · ${totalTime}`
            : `${chapterCount} ${chapterCount === 1 ? 'Chapter' : 'Chapters'}`;
          const coverUrl =
            !isMakhedama && typeof book.coverDataUrl === 'string' && book.coverDataUrl.trim()
              ? book.coverDataUrl.trim()
              : '';
          const showAdminMenu = Boolean(canManageBook?.(book));
          const isMenuOpen = openMenuId === book.id;

          return (
            <article
              key={`rel-${book.id}`}
              className={`relative flex w-[148px] shrink-0 snap-start flex-col ${
                book.isArchived ? 'opacity-75' : ''
              }`}
            >
              {book.isPremiumOnly && (
                <span
                  aria-label="Premium audiobook"
                  className="siba-gold-gradient pointer-events-none absolute top-2.5 right-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full text-black"
                >
                  <Crown className="h-4 w-4 fill-black" strokeWidth={1.75} />
                </span>
              )}

              {showAdminMenu && book.isArchived && (
                <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-semibold text-white">
                  Hidden
                </span>
              )}

              <button
                type="button"
                onClick={() => onOpenReleased(book)}
                className="relative aspect-[2/3] w-full overflow-hidden rounded-[16px] bg-[#161616] text-left transition active:scale-[0.98]"
              >
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt={book.title}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <AudiobookCover
                    title={book.title}
                    author={book.author || book.artist}
                    isMakhedama={isMakhedama}
                    isLocked={false}
                    status="released"
                    topLabel="AUDIOBOOK"
                    className="h-full w-full rounded-[16px] shadow-none"
                  />
                )}
              </button>

              <div className="mt-2.5 flex min-w-0 items-start justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onOpenReleased(book)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-[15px] font-semibold leading-snug text-white">
                    {book.title}
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-normal text-[#9E9EA6]">
                    {book.author || book.artist}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-[#8E8E93]">
                    <Headphones className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{metaLine}</span>
                  </p>
                </button>

                {showAdminMenu && (
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      aria-label={`Manage ${book.title}`}
                      aria-expanded={isMenuOpen}
                      aria-haspopup="menu"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId((prev) => (prev === book.id ? null : book.id));
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#8E8E93] transition hover:bg-white/10 hover:text-white active:scale-95"
                    >
                      <MoreVertical className="h-5 w-5" strokeWidth={1.75} />
                    </button>

                    {isMenuOpen && (
                      <div
                        role="menu"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 bottom-8 z-40 w-44 overflow-hidden rounded-[16px] bg-[#161616] py-1 shadow-[0_12px_32px_rgba(0,0,0,0.85)] ring-1 ring-white/10"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEditAudiobook?.(book);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-white transition hover:bg-white/10"
                        >
                          <Pencil className="h-4 w-4 text-white" strokeWidth={1.75} />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onToggleArchiveAudiobook?.(book);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-white transition hover:bg-white/10"
                        >
                          {book.isArchived ? (
                            <>
                              <Eye className="h-4 w-4 text-white" strokeWidth={1.75} />
                              <span>Unarchive / Show</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-4 w-4 text-[#9E9EA6]" strokeWidth={1.75} />
                              <span>Archive / Hide</span>
                            </>
                          )}
                        </button>

                        <div className="my-1 border-t border-white/10" />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onRequestDeleteAudiobook?.(book);
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-[#FF4D5E] transition hover:bg-white/10"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                          <span>Delete Permanently</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 4. Trending SA Top 5 — Home final section
// ---------------------------------------------------------------------------
interface TrendingSATop5Props {
  songs: Song[];
  songPlaysMap: Record<string, number>;
  profilesMap: Record<string, SocialProfile>;
  currentSongId: string | null;
  isPlaying: boolean;
  onSeeAll?: () => void;
  onPlaySong: (song: Song) => void;
}

export function TrendingSATop5({
  songs,
  songPlaysMap,
  profilesMap,
  currentSongId,
  isPlaying,
  onSeeAll,
  onPlaySong,
}: TrendingSATop5Props) {
  const top5 = songs.slice(0, 5);
  if (top5.length === 0) return null;

  return (
    <section aria-label="Trending SA Top 5" className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[20px] font-bold leading-tight tracking-tight text-white">
          Trending SA Top 5
        </h2>
        {onSeeAll && (
          <button
            type="button"
            onClick={onSeeAll}
            className="shrink-0 text-[13px] font-medium text-[#9E9EA6] transition hover:text-white"
          >
            See all
          </button>
        )}
      </div>

      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[16px] bg-[#161616] px-4">
        {top5.map((song, idx) => {
          const playingNow = currentSongId === song.id && isPlaying;
          const plays = songPlaysMap[song.id] ?? 0;
          const province = extractSongProvince(song, profilesMap) || 'South Africa';
          return (
            <button
              key={`top5-${song.id}`}
              type="button"
              onClick={() => onPlaySong(song)}
              className="flex w-full items-center gap-[14px] py-3 text-left transition hover:opacity-90 active:opacity-80"
            >
              <span className="font-numbers w-5 shrink-0 text-center text-[15px] font-bold text-[#8E8E93] tabular-nums">
                {idx + 1}
              </span>
              <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[12px] bg-[#0A0A0A]">
                <CoverArtwork
                  coverDataUrl={song.coverDataUrl}
                  alt={song.title}
                  watermarkSize="xs"
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[15px] font-semibold leading-snug text-white">
                    {song.title}
                  </p>
                  <PlayingEqualizer isPlaying={playingNow} />
                </div>
                <p className="truncate text-[13px] font-normal text-[#9E9EA6]">{song.artist}</p>
                <p className="font-numbers truncate text-[12px] font-normal text-[#8E8E93] tabular-nums">
                  {province} · {formatPlaysLabel(plays)}
                </p>
              </div>
              <span className="siba-gold-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-black">
                {playingNow ? (
                  <Pause className="h-4 w-4 fill-black" strokeWidth={1.75} />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-black" strokeWidth={1.75} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
