import {useId} from 'react';

interface VerifiedBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-[18px] w-[18px]',
  lg: 'h-5 w-5',
};

export function VerifiedBadge({size = 'sm', className = ''}: VerifiedBadgeProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `blue-electric-grad-${uid}`;
  const glowId = `blue-electric-glow-${uid}`;

  return (
    <span
      title="Verified Account"
      aria-label="Blue Electric Verified"
      className={`relative inline-flex shrink-0 items-center justify-center align-middle ${SIZE_MAP[size]} ${className}`}
      style={{
        filter:
          'drop-shadow(0 0 4px rgba(0, 229, 255, 0.95)) drop-shadow(0 0 8px rgba(0, 102, 255, 0.8))',
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="52%" stopColor="#00A3FF" />
            <stop offset="100%" stopColor="#0066FF" />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#80F4FF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0066FF" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer soft electric halo */}
        <circle cx="12" cy="12" r="11.5" fill={`url(#${glowId})`} />

        {/* Meta / Instagram scalloped verified seal in Blue Electric */}
        <path
          d="M12 1.6L14.3 3.3L17.1 2.9L18.2 5.5L20.8 6.6L20.4 9.4L22.1 11.7L20.4 14L20.8 16.8L18.2 17.9L17.1 20.5L14.3 20.1L12 21.8L9.7 20.1L6.9 20.5L5.8 17.9L3.2 16.8L3.6 14L1.9 11.7L3.6 9.4L3.2 6.6L5.8 5.5L6.9 2.9L9.7 3.3L12 1.6Z"
          fill={`url(#${gradId})`}
          stroke="#99F6FF"
          strokeWidth="0.65"
        />

        {/* Crisp white checkmark tick */}
        <path
          d="M7.6 12.1L10.4 14.9L16.3 8.8"
          stroke="#FFFFFF"
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Tiny electric lightning spark accent on tick */}
        <path
          d="M15.8 5.2L14.3 7.6H16L14.8 9.9"
          stroke="#E0FFFF"
          strokeWidth="1.05"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Micro electric corner sparks */}
        <path
          d="M2.5 5.4L4.2 6.1M21.4 4.8L19.8 6.2M20.9 18.8L19.4 17.7"
          stroke="#7DF9FF"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
