import {useEffect, useId, useRef, useState, type CSSProperties} from 'react';
import type {LikeAnimationOption, LikeColorOption} from '../types/studioStyle';

interface LoveButtonProps {
  isLoved: boolean;
  count?: number;
  onToggle: () => void;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
  label?: string;
  colorScheme?: LikeColorOption;
  animationStyle?: LikeAnimationOption;
  className?: string;
}

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function LoveButton({
  isLoved,
  onToggle,
  size = 'md',
  label,
  colorScheme = 'gold',
  animationStyle = 'pop',
  className = '',
}: LoveButtonProps) {
  const rawId = useId().replace(/:/g, '');
  const gradId = `love-electric-grad-${rawId}`;
  const glowId = `love-electric-glow-${rawId}`;

  const [bursting, setBursting] = useState(false);
  const prevLovedRef = useRef(isLoved);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isLoved && !prevLovedRef.current) {
      setBursting(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setBursting(false);
      }, 650);
    } else if (!isLoved) {
      setBursting(false);
    }
    prevLovedRef.current = isLoved;
  }, [isLoved]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const iconSizeClass =
    size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-7 w-7' : 'h-6 w-6';

  const palette =
    colorScheme === 'gold'
      ? {
          stop0: '#FFE27A',
          stop50: '#F5BE3F',
          stop100: '#D97706',
          stroke: '#FFF0A8',
          crack: '#FFF7CC',
          crackAccent: '#F5BE3F',
          sparkMain: '#F5BE3F',
          sparkDot: '#FFE27A',
          shadow: 'drop-shadow(0 0 6px rgba(245, 190, 63, 0.95)) drop-shadow(0 0 14px rgba(217, 119, 6, 0.65))',
          labelClass: 'text-[#F5BE3F]',
        }
      : colorScheme === 'white'
        ? {
            stop0: '#FFFFFF',
            stop50: '#E2E8F0',
            stop100: '#CBD5E1',
            stroke: '#FFFFFF',
            crack: '#E0F7FF',
            crackAccent: '#FFFFFF',
            sparkMain: '#FFFFFF',
            sparkDot: '#BAE6FD',
            shadow: 'drop-shadow(0 0 6px rgba(255, 255, 255, 0.95)) drop-shadow(0 0 14px rgba(186, 230, 253, 0.65))',
            labelClass: 'text-white',
          }
        : {
            stop0: '#FF526A',
            stop50: '#FF1A36',
            stop100: '#B8001D',
            stroke: '#FF8FA0',
            crack: '#FFD6DC',
            crackAccent: '#FF3B5C',
            sparkMain: '#FF2E4D',
            sparkDot: '#FF9AA6',
            shadow: 'drop-shadow(0 0 6px rgba(255, 30, 56, 0.95)) drop-shadow(0 0 14px rgba(255, 0, 44, 0.65))',
            labelClass: 'text-[#FF526A]',
          };

  const lovedAnimClass = !isLoved
    ? 'group-hover:scale-110'
    : bursting
      ? 'animate-love-pop'
      : animationStyle === 'glow'
        ? 'animate-love-glow'
        : animationStyle === 'bounce'
          ? 'animate-love-bounce'
          : 'animate-red-heartbeat';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={isLoved ? 'Unlike song' : 'Love song'}
      aria-pressed={isLoved}
      className={`group relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-2 transition active:scale-95 ${className}`}
    >
      <span className="relative inline-flex items-center justify-center">
        {bursting && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            {SPARK_ANGLES.map((angle, idx) => (
              <span
                key={angle}
                style={{'--spark-angle': `${angle}deg`} as CSSProperties}
                className="animate-red-spark absolute top-1/2 left-1/2 block"
              >
                {idx % 2 === 0 ? (
                  <span
                    className="block h-2.5 w-[2px] rounded-full"
                    style={{
                      backgroundColor: palette.sparkMain,
                      boxShadow: `0 0 8px ${palette.sparkMain}, 0 0 14px ${palette.sparkDot}`,
                    }}
                  />
                ) : (
                  <span
                    className="block h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: palette.sparkDot,
                      boxShadow: `0 0 8px ${palette.sparkMain}, 0 0 12px ${palette.sparkDot}`,
                    }}
                  />
                )}
              </span>
            ))}
          </span>
        )}

        <svg
          viewBox="0 0 28 28"
          className={`${iconSizeClass} overflow-visible transition-transform duration-150 ${lovedAnimClass}`}
          style={isLoved ? {filter: palette.shadow} : undefined}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.stop0} />
              <stop offset="50%" stopColor={palette.stop50} />
              <stop offset="100%" stopColor={palette.stop100} />
            </linearGradient>
            <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="1.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {isLoved ? (
            <>
              <path
                d="M14 24.2C13.6 24.2 13.2 24.05 12.9 23.78C7.1 18.6 3 14.9 3 9.9C3 6.3 5.8 3.6 9.3 3.6C11.3 3.6 13.1 4.55 14 6.1C14.9 4.55 16.7 3.6 18.7 3.6C22.2 3.6 25 6.3 25 9.9C25 14.9 20.9 18.6 15.1 23.78C14.8 24.05 14.4 24.2 14 24.2Z"
                fill={`url(#${gradId})`}
                stroke={palette.stroke}
                strokeWidth="1.2"
              />
              <g filter={`url(#${glowId})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 7.5 L12.4 11.2 L15 13 L13 17.5" stroke={palette.crack} strokeWidth="1.25" />
                <path d="M18.8 8.2 L17 11.4 L18.6 13" stroke={palette.stroke} strokeWidth="1" />
                <path d="M2.2 6.8 L4.4 7.6 L3.8 9" stroke={palette.crackAccent} strokeWidth="1.2" />
                <path d="M25.8 6.8 L23.6 7.6 L24.2 9" stroke={palette.crackAccent} strokeWidth="1.2" />
                <circle cx="5.2" cy="3.2" r="0.9" fill={palette.stroke} />
                <circle cx="22.8" cy="3.2" r="0.9" fill={palette.stroke} />
              </g>
            </>
          ) : (
            <path
              d="M14 23.6C13.7 23.6 13.4 23.48 13.15 23.25C7.6 18.3 3.6 14.7 3.6 9.95C3.6 6.7 6.15 4.2 9.35 4.2C11.2 4.2 12.95 5.1 14 6.55C15.05 5.1 16.8 4.2 18.65 4.2C21.85 4.2 24.4 6.7 24.4 9.95C24.4 14.7 20.4 18.3 14.85 23.25C14.6 23.48 14.3 23.6 14 23.6Z"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </span>

      {label && (
        <span className={`text-xs font-bold tracking-wider ${isLoved ? palette.labelClass : 'text-white'}`}>
          {label}
        </span>
      )}
    </button>
  );
}
