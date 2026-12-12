import {useId} from 'react';

interface ElectricALogoProps {
  className?: string;
  compact?: boolean;
}

export function ElectricALogo({className = '', compact = false}: ElectricALogoProps) {
  const rawId = useId().replace(/:/g, '');
  const glowId = `electric-glow-${rawId}`;
  const boltGlowId = `bolt-glow-${rawId}`;
  const bgGradId = `electric-bg-${rawId}`;
  const crackGradId = `crack-grad-${rawId}`;

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-black select-none ${className}`}
      aria-label="AYBULLO Electric A Logo"
    >
      <svg
        viewBox="0 0 240 240"
        className="h-full w-full"
        role="img"
        aria-label="AYBULLO Blue Electric A Logo"
      >
        <defs>
          <radialGradient id={bgGradId} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#0095FF" stopOpacity="0.42" />
            <stop offset="45%" stopColor="#0051B8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={crackGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#99F6FF" />
            <stop offset="50%" stopColor="#00D4FF" />
            <stop offset="100%" stopColor="#007BFF" />
          </linearGradient>

          <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="5" result="blur1" />
            <feGaussianBlur stdDeviation="11" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id={boltGlowId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ambient Blue Electric Energy Aura */}
        <circle cx="120" cy="120" r="112" fill={`url(#${bgGradId})`} />

        {/* Outer Lightning Arcs */}
        {!compact && (
          <g filter={`url(#${boltGlowId})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M36 74 L56 84 L48 98 L68 108"
              stroke="#00D4FF"
              strokeWidth="2.4"
              opacity="0.95"
            />
            <path
              d="M52 34 L66 56 L58 64 L76 80"
              stroke="#67E8F9"
              strokeWidth="2"
              opacity="0.9"
            />
            <path
              d="M204 72 L182 86 L190 98 L168 112"
              stroke="#00D4FF"
              strokeWidth="2.4"
              opacity="0.95"
            />
            <path
              d="M188 38 L174 58 L182 66 L164 84"
              stroke="#67E8F9"
              strokeWidth="2"
              opacity="0.9"
            />
            <path
              d="M38 178 L60 164 L54 152 L74 140"
              stroke="#00B8FF"
              strokeWidth="2.2"
              opacity="0.9"
            />
            <path
              d="M202 178 L180 162 L186 150 L164 138"
              stroke="#00B8FF"
              strokeWidth="2.2"
              opacity="0.9"
            />
            <path
              d="M120 14 L115 30 L125 36 L119 50"
              stroke="#7DD3FC"
              strokeWidth="2.2"
            />
          </g>
        )}

        {/* Electric Blue Sparks */}
        <g filter={`url(#${boltGlowId})`}>
          <circle cx="44" cy="52" r="2.6" fill="#A5F3FC" />
          <circle cx="196" cy="50" r="2.8" fill="#A5F3FC" />
          <circle cx="30" cy="124" r="2.4" fill="#00D4FF" />
          <circle cx="210" cy="126" r="2.4" fill="#00D4FF" />
          <circle cx="58" cy="196" r="2.6" fill="#67E8F9" />
          <circle cx="184" cy="196" r="2.6" fill="#67E8F9" />
          <circle cx="120" cy="24" r="2.8" fill="#E0F2FE" />
          {!compact && (
            <>
              <circle cx="78" cy="36" r="1.8" fill="#38BDF8" />
              <circle cx="164" cy="36" r="1.8" fill="#38BDF8" />
              <circle cx="42" cy="152" r="1.8" fill="#7DD3FC" />
              <circle cx="198" cy="150" r="1.8" fill="#7DD3FC" />
              <circle cx="120" cy="206" r="2" fill="#38BDF8" />
              <path d="M84 198 L88 206 L96 202" stroke="#00D4FF" strokeWidth="1.8" fill="none" />
              <path d="M156 198 L152 206 L144 202" stroke="#00D4FF" strokeWidth="1.8" fill="none" />
            </>
          )}
        </g>

        {/* Bold White "A" Letter with Blue Electric Outer Glow */}
        <g filter={`url(#${glowId})`}>
          <path
            d="M120 42 L182 192 H152 L139 158 H101 L88 192 H58 L120 42 Z M109 134 H131 L120 98 L109 134 Z"
            fill="#FFFFFF"
            fillRule="evenodd"
            stroke="#00D4FF"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>

        {/* Blue Electric Cracks Inside the White "A" */}
        <g
          filter={`url(#${boltGlowId})`}
          fill="none"
          stroke={`url(#${crackGradId})`}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Apex & upper left leg crack */}
          <path d="M120 48 L114 66 L123 76 L112 92" strokeWidth="2.6" />
          {/* Left leg jagged lightning crack */}
          <path d="M104 108 L92 126 L100 135 L84 158 L90 170 L74 188" strokeWidth="2.8" />
          <path d="M92 126 L80 132" strokeWidth="1.8" />
          {/* Right leg jagged lightning crack */}
          <path d="M132 90 L144 110 L137 120 L154 146 L148 158 L166 186" strokeWidth="2.8" />
          <path d="M144 110 L156 116" strokeWidth="1.8" />
          {/* Crossbar crack */}
          <path d="M102 146 L114 142 L122 150 L138 144" strokeWidth="2.4" />
        </g>
      </svg>
    </div>
  );
}
