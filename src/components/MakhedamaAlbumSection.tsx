import {Lock, MoreVertical, Music, Unlock} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';

const RELEASE_TIMESTAMP_KEY = 'aybullo_makhedama_release_ts_v1';
const RELEASE_NOTIFIED_KEY = 'aybullo_makhedama_notified_v1';

// 68 Days : 12 Hours : 34 Mins : 20 Secs
const INITIAL_COUNTDOWN_MS = ((68 * 24 + 12) * 3600 + 34 * 60 + 20) * 1000;

interface MakhedamaAlbumSectionProps {
  onLockedTrackTap: (daysLeft: number) => void;
  onAlbumReleased: () => void;
}

function getOrInitTargetTimestamp(): number {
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
  onLockedTrackTap,
  onAlbumReleased,
}: MakhedamaAlbumSectionProps) {
  const targetMs = useMemo(() => getOrInitTargetTimestamp(), []);
  const [remaining, setRemaining] = useState(() => computeRemaining(targetMs));
  const [activeMenuTrack, setActiveMenuTrack] = useState<number | null>(null);
  const notifiedRef = useRef<boolean>(false);

  const isReleased = remaining.diff <= 0;

  useEffect(() => {
    try {
      notifiedRef.current = localStorage.getItem(RELEASE_NOTIFIED_KEY) === '1';
    } catch {
      notifiedRef.current = false;
    }

    const tick = () => {
      const next = computeRemaining(targetMs);
      setRemaining(next);
      if (next.diff <= 0 && !notifiedRef.current) {
        notifiedRef.current = true;
        try {
          localStorage.setItem(RELEASE_NOTIFIED_KEY, '1');
        } catch {
          // ignore
        }
        onAlbumReleased();
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [onAlbumReleased, targetMs]);

  const tracks = useMemo(() => Array.from({length: 18}, (_, idx) => idx + 1), []);
  const pad2 = (n: number) => n.toString().padStart(2, '0');

  const handleTrackInteract = (trackNum: number) => {
    if (!isReleased) {
      onLockedTrackTap(remaining.days);
    } else {
      setActiveMenuTrack(trackNum);
    }
  };

  return (
    <section
      aria-label="MAKHEDAMA Upcoming Album"
      className="mt-8 rounded-2xl border border-white/10 bg-black p-4 sm:p-5"
    >
      {/* Album Cover Card — User Cover Photo + Red Blurred MAKHEDAMA + Gold UPCOMING Badge */}
      <div className="relative mx-auto flex aspect-square max-w-[300px] flex-col items-center justify-end overflow-hidden rounded-3xl border border-white/15 bg-black p-5 shadow-2xl">
        <img
          src="/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg"
          alt="AYBULLO MAKHEDAMA album cover"
          className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-500 ${
            isReleased ? 'blur-none scale-100' : 'blur-[2.5px] scale-105'
          }`}
        />

        {/* Subtle bottom gradient for red blurred MAKHEDAMA teaser contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/95 via-black/60 to-transparent"
        />

        {/* Gold UPCOMING Badge on cover */}
        <span className="absolute top-3.5 right-3.5 z-10 rounded-full bg-[#F5C143] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-black shadow-md">
          {isReleased ? 'OUT NOW' : 'UPCOMING'}
        </span>

        {/* Red + Blur "MAKHEDAMA" Teaser Title */}
        <h2
          className={`relative z-10 select-none text-center text-3xl font-black tracking-[0.18em] text-[#FF2626] transition-all duration-500 ${
            isReleased ? 'blur-none' : 'blur-[4.5px]'
          }`}
          style={{
            textShadow: '0 0 20px rgba(255, 38, 38, 0.95), 0 0 38px rgba(220, 38, 38, 0.7)',
          }}
        >
          MAKHEDAMA
        </h2>

        <p className="relative z-10 mt-1 text-[11px] font-semibold uppercase tracking-[0.26em] text-white/80">
          AYBULLO · 18 TRACKS
        </p>
      </div>

      {/* Live Countdown Under Album (Gold) */}
      <div className="mt-5 text-center">
        <p className="text-sm font-bold tracking-wide text-[#F5C143]">
          {isReleased ? 'MAKHEDAMA IS OUT NOW!' : `Only ${remaining.days} days to release`}
        </p>

        <p
          aria-live="polite"
          className="font-mono-tabular mt-1.5 text-base font-extrabold tracking-wide text-[#F5C143] sm:text-lg"
        >
          {remaining.days} Days : {pad2(remaining.hours)} Hours : {pad2(remaining.mins)} Mins :{' '}
          {pad2(remaining.secs)} Secs
        </p>
      </div>

      {/* 18 Tracks in Clean ROW Style */}
      <div className="mt-6 divide-y divide-white/[0.08] border-t border-white/10">
        {tracks.map((trackNum) => {
          const numStr = pad2(trackNum);
          return (
            <div
              key={trackNum}
              className="flex items-center gap-3 py-2.5 px-1 transition hover:bg-white/[0.03]"
            >
              <button
                type="button"
                onClick={() => handleTrackInteract(trackNum)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                {/* Lock Icon */}
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#121212] text-[#F5C143]">
                  {isReleased ? (
                    <Unlock className="h-4 w-4" strokeWidth={2.2} />
                  ) : (
                    <Lock className="h-4 w-4" strokeWidth={2.2} />
                  )}
                </span>

                {/* Track Number 01-18 */}
                <span className="font-mono-tabular w-6 shrink-0 text-xs font-bold text-[#F5C143]">
                  {numStr}
                </span>

                {/* Track Name: "Aybullo" in White + Blur (Spotify style) */}
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm font-bold text-white transition-all duration-500 sm:text-[15px] ${
                      isReleased ? 'blur-none' : 'select-none blur-[4.5px]'
                    }`}
                    style={
                      isReleased
                        ? undefined
                        : {textShadow: '0 0 10px rgba(255, 255, 255, 0.55)'}
                    }
                  >
                    Aybullo
                  </p>
                </div>
              </button>

              {/* 3 Dots Button */}
              <button
                type="button"
                onClick={() => {
                  if (!isReleased) {
                    onLockedTrackTap(remaining.days);
                  } else {
                    setActiveMenuTrack(trackNum);
                  }
                }}
                aria-label={`Track ${numStr} options`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <MoreVertical className="h-5 w-5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Unlocked Track Info Sheet (when countdown hits 0) */}
      {activeMenuTrack !== null && isReleased && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveMenuTrack(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 gold-glow sm:rounded-2xl"
          >
            <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#1A1A1A]">
                <Music className="h-5 w-5 text-[#F5BE3F]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Track {pad2(activeMenuTrack)} · Aybullo
                </h3>
                <p className="text-xs text-[#F5C143]">MAKHEDAMA</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveMenuTrack(null)}
              className="min-h-[44px] w-full rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black"
            >
              CLOSE
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
