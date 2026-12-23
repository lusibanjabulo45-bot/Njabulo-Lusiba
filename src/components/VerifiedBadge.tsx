import {useId} from 'react';

interface VerifiedBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'blue' | 'gold';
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
  const gradId = `verified-gold-flat-${uid}`;

  return (
    <span
      title="Verified"
      aria-label="Verified"
      className={`relative inline-flex shrink-0 items-center justify-center align-middle ${SIZE_MAP[size]} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={gradId} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="52%" stopColor="#EAB308" />
            <stop offset="100%" stopColor="#B47B09" />
          </linearGradient>
        </defs>

        {/* Flat gold gradient circle — NO glow, NO halo */}
        <circle cx="12" cy="12" r="10.5" fill={`url(#${gradId})`} />

        {/* Crisp white checkmark */}
        <path
          d="M7.5 12.2L10.6 15.3L16.7 9"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
