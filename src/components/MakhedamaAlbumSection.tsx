import {ArrowLeft, Bell, Check, Eye, Lock, MoreVertical, Music, Share2, Unlock} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {formatSpacedCount} from '../data/socialSeed';
import type {StudioStyleConfig} from '../types/studioStyle';
import type {ComingSoonItem} from '../utils/monetizationStore';

const RELEASE_TIMESTAMP_KEY = 'aybullo_makhedama_release_ts_v1';
const RELEASE_NOTIFIED_KEY = 'aybullo_makhedama_notified_v1';

// Default MAKHEDAMA release countdown (61 Days : 08 Hours : 11 Mins : 20 Secs)
const INITIAL_COUNTDOWN_MS = ((61 * 24 + 8) * 3600 + 11 * 60 + 20) * 1000;

export const DEFAULT_MAKHEDAMA_COVER = '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg';

export function getMakhedamaTargetTimestamp(): number {
  try {
    const saved = localStorage.getItem(RELEASE_TIMESTAMP_KEY);
    if (saved) {
      const parsed = Number(saved);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }
    const target = Date.now() + INITIAL_COUNTDOWN_MS + 950;
    localStorage.setItem(RELEASE_TIMESTAMP_KEY, String(target));
    return target;
  } catch {
    return Date.now() + INITIAL_COUNTDOWN_MS + 950;
  }
}

interface MakhedamaAlbumSectionProps {
  studioStyle?: StudioStyleConfig;
  item?: ComingSoonItem;
  isNotified?: boolean;
  waitingCountOverride?: number;
  onToggleNotify?: (itemId: string) => void;
  onPreviewMissing?: () => void;
  onBack?: () => void;
  onShare?: (title: string, artist: string) => void;
  onLockedTrackTap: (daysLeft: number) => void;
  onAlbumReleased: () => void;
}

function computeRemaining(targetMs: number) {
  const diff = Math.max(0, targetMs - Date.now());
  const totalSecs = Math.floor(diff / 1000);
  const days = Math.floor(totalSecs / 86400);
  const hours = Math.floor((totalSecs % 86400) / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  return {diff, days, hours, mins, secs};
}

export function MakhedamaAlbumSection({
  item,
  isNotified = false,
  waitingCountOverride,
  onToggleNotify,
  onBack,
  onShare,
  onLockedTrackTap,
  onAlbumReleased,
}: MakhedamaAlbumSectionProps) {
  const itemId = item?.id ?? 'makhedama-album';
  const title = item?.title ?? 'MAKHEDAMA';
  const artist = item?.artist ?? 'AYBULLO';
  const coverUrl = item?.coverDataUrl || DEFAULT_MAKHEDAMA_COVER;
  const trackCount = item?.trackCount ?? 18;
  const baseWaiting = item?.baseWaiting ?? 0;
  const targetMs = useMemo(
    () => (item?.releaseAtMs ? item.releaseAtMs : getMakhedamaTargetTimestamp()),
    [item?.releaseAtMs],
  );

  const [remaining, setRemaining] = useState(() => computeRemaining(targetMs));
  const [activeMenuTrack, setActiveMenuTrack] = useState<{number: number; title: string} | null>(
    null,
  );
  const notifiedRef = useRef<boolean>(false);

  const isReleased = remaining.diff <= 0;
  const waitingCount =
    typeof waitingCountOverride === 'number'
      ? waitingCountOverride
      : baseWaiting;

  useEffect(() => {
    try {
      notifiedRef.current = localStorage.getItem(`${RELEASE_NOTIFIED_KEY}_${itemId}`) === '1';
    } catch {
      notifiedRef.current = false;
    }

    const tick = () => {
      const next = computeRemaining(targetMs);
      setRemaining(next);
      if (next.diff <= 0 && !notifiedRef.current) {
        notifiedRef.current = true;
        try {
          localStorage.setItem(`${RELEASE_NOTIFIED_KEY}_${itemId}`, '1');
        } catch {
          // ignore
        }
        onAlbumReleased();
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [itemId, onAlbumReleased, targetMs]);

  const tracks = useMemo(() => {
    if (item?.tracks && item.tracks.length > 0) return item.tracks;
    return Array.from({length: trackCount}, (_, idx) => ({
      number: idx + 1,
      title: item?.artist || 'Aybullo',
    }));
  }, [item?.artist, item?.tracks, trackCount]);

  const pad2 = (n: number) => n.toString().padStart(2, '0');

  const handleTrackInteract = (track: {number: number; title: string}) => {
    if (!isReleased) {
      onLockedTrackTap(remaining.days);
    } else {
      setActiveMenuTrack(track);
    }
  };

  return (
    <section
      aria-label={`${title} Coming Soon Preview`}
      className="relative overflow-hidden rounded-[24px] bg-black pb-6"
    >
      {/* Big Blurred Cover Backdrop (black + gold, zero red/blue) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[430px] overflow-hidden"
      >
        <img
          src={coverUrl}
          alt=""
          className="h-full w-full scale-125 object-cover opacity-35 blur-2xl"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/65 to-black" />
      </div>

      <div className="relative z-10 px-4 pt-4">
        {/* Top Row: Back glass button | Title centered | Share glass button */}
        <div className="mb-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-md transition active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <p className="font-numbers truncate text-center text-[15px] font-extrabold uppercase tracking-[0.12em] text-white">
            {title}
          </p>

          <button
            type="button"
            onClick={() => onShare?.(title, artist)}
            aria-label={`Share ${title}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-md transition active:scale-95"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>

        {/* Album Cover Card — Black + Gold ONLY */}
        <div className="relative mx-auto flex aspect-square max-w-[270px] flex-col items-center justify-end overflow-hidden rounded-[24px] border border-[#FFC107]/35 bg-black p-5">
          <img
            src={coverUrl}
            alt={`${artist} ${title} cover`}
            className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-500 ${
              isReleased ? 'scale-100 blur-none' : 'scale-105 blur-[2px] brightness-[0.65]'
            }`}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black via-black/70 to-transparent"
          />

          {/* Top-left Gold COMING SOON pill */}
          <span className="absolute top-3.5 left-3.5 z-10 rounded-full bg-[#FFC107] px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-black">
            {isReleased ? 'OUT NOW' : 'COMING SOON'}
          </span>

          {/* Top-right Lock Glass Indicator */}
          <span className="absolute top-3.5 right-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[#FFC107]/45 bg-black/70 text-[#FFC107] backdrop-blur-md">
            {isReleased ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          </span>

          {/* Title (gold accent, blurred when locked) */}
          <h2
            className={`font-numbers relative z-10 select-none text-center text-[28px] font-black uppercase tracking-[0.14em] text-white transition-all duration-500 ${
              isReleased ? 'blur-none' : 'blur-[3px]'
            }`}
          >
            {title}
          </h2>

          {/* Glass Pill: ARTIST · 18 TRACKS */}
          <span className="relative z-10 mt-2 rounded-full border border-white/20 bg-black/65 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-md">
            {artist} · {trackCount} {trackCount === 1 ? 'TRACK' : 'TRACKS'}
          </span>
        </div>

        {/* Gold Countdown Text + Live Countdown Glass Boxes */}
        <div className="mt-6 text-center">
          <p className="font-numbers text-[14px] font-bold tracking-wide text-[#FFC107]">
            {isReleased ? `${title} IS OUT NOW!` : `Only ${remaining.days} days to release`}
          </p>

          <div
            aria-live="polite"
            className="mt-3 flex items-center justify-center gap-1.5 sm:gap-2"
          >
            {[
              {val: pad2(remaining.days), label: 'Days'},
              {val: pad2(remaining.hours), label: 'Hours'},
              {val: pad2(remaining.mins), label: 'Mins'},
              {val: pad2(remaining.secs), label: 'Secs'},
            ].map((unit, idx) => (
              <div key={unit.label} className="flex items-center gap-1.5 sm:gap-2">
                <div className="min-w-[60px] rounded-[14px] border border-[#FFC107]/35 bg-white/[0.06] px-2.5 py-2.5 backdrop-blur-md">
                  <p className="font-numbers text-[22px] font-extrabold leading-none text-white">
                    {unit.val}
                  </p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#FFC107]">
                    {unit.label}
                  </p>
                </div>
                {idx < 3 && (
                  <span className="font-numbers text-[18px] font-black text-[#FFC107]">:</span>
                )}
              </div>
            ))}
          </div>

          {/* Gold Notify Me Toggle + Waiting Count */}
          <div className="mt-5 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleNotify?.(itemId)}
              className={`flex min-h-[48px] w-full max-w-[260px] items-center justify-center gap-2 rounded-full px-5 text-[14px] font-black transition active:scale-[0.98] ${
                isNotified
                  ? 'border border-[#FFC107] bg-[#1A1405] text-[#FFC107]'
                  : 'bg-[#FFC107] text-black hover:bg-[#FFD038]'
              }`}
            >
              {isNotified ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.8} />
                  <span>Notified</span>
                </>
              ) : (
                <>
                  <Bell className="h-4 w-4 fill-black" />
                  <span>Notify Me</span>
                </>
              )}
            </button>

            <p className="font-numbers flex items-center gap-1.5 text-[12px] font-semibold text-[#A1A1AA]">
              <Eye className="h-3.5 w-3.5 text-[#FFC107]" />
              <span>{formatSpacedCount(waitingCount)} waiting</span>
            </p>
          </div>
        </div>

        {/* Locked Tracklist: Gold Lock, Gold Number 01/02, Blurred Title */}
        <div className="mt-7 divide-y divide-white/[0.08] border-t border-white/10">
          {tracks.map((track) => {
            const numStr = pad2(track.number);
            return (
              <div
                key={track.number}
                className="flex items-center gap-3 px-1 py-3 transition hover:bg-white/[0.03]"
              >
                <button
                  type="button"
                  onClick={() => handleTrackInteract(track)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#141414] text-[#FFC107]">
                    {isReleased ? (
                      <Unlock className="h-4 w-4" strokeWidth={2.2} />
                    ) : (
                      <Lock className="h-4 w-4" strokeWidth={2.2} />
                    )}
                  </span>

                  <span className="font-numbers w-6 shrink-0 text-[13px] font-bold text-[#FFC107]">
                    {numStr}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-[15px] font-bold text-white transition-all duration-500 ${
                        isReleased ? 'blur-none' : 'select-none blur-[5px]'
                      }`}
                    >
                      {track.title}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleTrackInteract(track)}
                  aria-label={`Track ${numStr} options`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Unlocked Track Info Sheet */}
      {activeMenuTrack !== null && isReleased && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveMenuTrack(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-[#FFC107]/50 bg-[#0D0D0D] p-5 sm:rounded-2xl"
          >
            <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#1A1A1A]">
                <Music className="h-5 w-5 text-[#FFC107]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Track {pad2(activeMenuTrack.number)} · {activeMenuTrack.title}
                </h3>
                <p className="text-xs text-[#FFC107]">{title}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveMenuTrack(null)}
              className="min-h-[44px] w-full rounded-xl bg-[#FFC107] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black"
            >
              CLOSE
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
