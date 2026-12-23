import {Zap} from 'lucide-react';
import {useEffect, useState} from 'react';
import {SIBATUNE_FEATHER_TRANSPARENT} from './PremiumALogo';

interface ElectricSplashProps {
  albumTitle?: string;
  artistName?: string;
  onFinished: () => void;
}

/**
 * 1.8s Final Signature + Shine SibaTune Splash Animation on pure black:
 * - 0.0–1.0s: Gold feather & ribbon draw stroke by stroke from bottom tip up like a hand signing (no fade/pop).
 * - 1.0–1.5s: Same gold pen continues smoothly clockwise to draw the double gold circle around the feather.
 * - 1.5–1.8s: Diagonal gold shine sweeps once left-to-right across the exact feather + circle with subtle glow,
 *             holds final look matching the screenshot, then fades smoothly into Home.
 */
export function ElectricSplash({onFinished}: ElectricSplashProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFadingOut(true), 1860);
    const doneTimer = window.setTimeout(() => onFinished(), 2260);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinished]);

  return (
    <div
      role="status"
      aria-label="Loading SibaTune"
      onClick={onFinished}
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black transition-opacity duration-400 ease-out ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="relative h-48 w-48 select-none sm:h-56 sm:w-56">
        {/* Subtle one-time golden aura flash syncing with the shine sweep (1.5–1.8s) */}
        <div
          aria-hidden="true"
          className="animate-splash-aura-flash pointer-events-none absolute -inset-6 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 215, 0, 0.36) 0%, rgba(255, 193, 7, 0.14) 42%, transparent 72%)',
          }}
        />

        {/* Phase 1 (0.0–1.0s) + Phase 2 (1.0–1.5s): Signature stroke-by-stroke feather mask + clockwise ring draw mask */}
        <svg
          viewBox="0 0 100 100"
          className="relative z-10 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            {/* Keep feather mask strictly inside inner ring radius so outer double ring stays hidden until 1.0s */}
            <clipPath id="splashInnerFeatherClip">
              <circle cx="50" cy="50" r="37.2" />
            </clipPath>

            {/* Hand-signing bezier mask revealing the exact gold ribbon & feather from bottom tip upward */}
            <mask id="splashFeatherSigMask" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
              <rect x="0" y="0" width="100" height="100" fill="black" />
              {/* Ribbon left upward hook */}
              <path
                d="M 24 73 Q 18 62 21 51"
                pathLength="100"
                fill="none"
                stroke="white"
                strokeWidth="12"
                strokeLinecap="round"
                className="splash-sig-ribbon-tip"
              />
              {/* Main sweeping ribbon curve across bottom to feather base */}
              <path
                d="M 21 54 Q 32 51 44 65 Q 55 79 68 82 Q 77 82 74 70"
                pathLength="100"
                fill="none"
                stroke="white"
                strokeWidth="16"
                strokeLinecap="round"
                className="splash-sig-ribbon"
              />
              {/* Central feather quill spine drawing smoothly from bottom tip UP */}
              <path
                d="M 70 76 Q 67 52 57 38 Q 49 28 39 23"
                pathLength="100"
                fill="none"
                stroke="white"
                strokeWidth="16"
                strokeLinecap="round"
                className="splash-sig-quill"
              />
              {/* Left feather vane curves fanning up */}
              <path
                d="M 65 73 Q 55 57 46 39 Q 42 30 38 22"
                pathLength="100"
                fill="none"
                stroke="white"
                strokeWidth="15"
                strokeLinecap="round"
                className="splash-sig-left-vane"
              />
              {/* Right feather vane curves fanning up */}
              <path
                d="M 73 70 Q 77 52 68 37 Q 58 26 42 21"
                pathLength="100"
                fill="none"
                stroke="white"
                strokeWidth="16"
                strokeLinecap="round"
                className="splash-sig-right-vane"
              />
            </mask>

            {/* Same gold pen continues smoothly clockwise (1.0–1.5s) to draw outer double gold circle */}
            <mask id="splashRingDrawMask" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
              <rect x="0" y="0" width="100" height="100" fill="black" />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="white"
                strokeWidth="12"
                strokeLinecap="butt"
                transform="rotate(-90 50 50)"
                className="animate-splash-ring-cw"
              />
              <circle
                cx="50"
                cy="50"
                r="39"
                fill="none"
                stroke="white"
                strokeWidth="4.5"
                strokeLinecap="butt"
                transform="rotate(-90 50 50)"
                className="animate-splash-inner-ring-cw"
              />
            </mask>
          </defs>

          {/* Phase 1: Exact transparent gold feather & ribbon drawn stroke-by-stroke */}
          <g clipPath="url(#splashInnerFeatherClip)">
            <g mask="url(#splashFeatherSigMask)">
              <image
                href={SIBATUNE_FEATHER_TRANSPARENT}
                x="0"
                y="0"
                width="100"
                height="100"
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          </g>

          {/* Phase 2: Exact outer double gold ring drawn clockwise */}
          <g mask="url(#splashRingDrawMask)">
            <image
              href={SIBATUNE_FEATHER_TRANSPARENT}
              x="0"
              y="0"
              width="100"
              height="100"
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        </svg>

        {/* Phase 3: Exact final feather-in-double-gold-circle mark matching the screenshot */}
        <img
          src={SIBATUNE_FEATHER_TRANSPARENT}
          alt="SibaTune"
          draggable={false}
          decoding="async"
          className="animate-splash-full-reveal pointer-events-none absolute inset-0 z-20 h-full w-full object-contain"
        />

        {/* Phase 3: Diagonal gold shine sweep clipped EXACTLY to the logo silhouette (zero box!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
          style={{
            WebkitMaskImage: `url(${SIBATUNE_FEATHER_TRANSPARENT})`,
            WebkitMaskSize: 'contain',
            WebkitMaskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskImage: `url(${SIBATUNE_FEATHER_TRANSPARENT})`,
            maskSize: 'contain',
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
          }}
        >
          <div
            className="animate-splash-shine-sweep h-full w-[60%]"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,244,196,0.75) 45%, rgba(255,255,255,0.95) 50%, rgba(255,215,0,0.65) 58%, rgba(255,255,255,0) 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function SongLoadFlash({active, title}: {active: boolean; title?: string}) {
  if (!active) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-14 left-1/2 z-[70] -translate-x-1/2 rounded-full border border-[#FFD700]/70 bg-[#0D0A02]/95 px-4 py-1.5 text-[11px] font-extrabold tracking-wider text-[#FFD700] shadow-[0_0_20px_rgba(255,215,0,0.38)] backdrop-blur-md"
    >
      <span className="inline-flex items-center gap-1.5">
        <Zap className="h-3.5 w-3.5 animate-pulse fill-current" />
        <span className="max-w-[200px] truncate">{title ? `Buffering ${title}...` : 'Buffering audio...'}</span>
      </span>
    </div>
  );
}
