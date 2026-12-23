interface PremiumALogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export const SIBATUNE_FEATHER_LOGO_HD = '/assets/sibatune-feather-logo.jpg';
export const SIBATUNE_FEATHER_LOGO_1080 = '/assets/sibatune-feather-1080.jpg';
export const SIBATUNE_FEATHER_TRANSPARENT = '/assets/sibatune-feather-transparent.png';

/**
 * Renders the EXACT SibaTune feather logo image (gold feather inside double thin gold rings on pure black).
 * Zero redrawing, zero glow, zero shadow, zero shine, zero overlay.
 */
export function FlatFeatherMark({
  className = '',
  title = 'SibaTune',
}: {
  className?: string;
  color?: string;
  title?: string;
}) {
  return (
    <img
      src={SIBATUNE_FEATHER_LOGO_1080}
      alt={title}
      draggable={false}
      decoding="async"
      className={`block select-none bg-black object-contain ${className}`}
    />
  );
}

export function PremiumALogo({
  size = 84,
  showWordmark = false,
  className = '',
}: PremiumALogoProps) {
  return (
    <div
      className={`inline-flex flex-col items-center select-none ${className}`}
      aria-label="SibaTune Feather Logo"
    >
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
        }}
        className="flex items-center justify-center bg-transparent"
      >
        <img
          src={SIBATUNE_FEATHER_TRANSPARENT}
          alt="SibaTune"
          draggable={false}
          decoding="async"
          className="h-full w-full select-none object-contain"
        />
      </div>

      {showWordmark && (
        <div className="mt-2.5 text-center leading-tight">
          <p className="text-[32px] font-black leading-none tracking-tight">
            <span className="text-white">Siba</span>
            <span className="text-[#FFC107]">Tune</span>
          </p>
        </div>
      )}
    </div>
  );
}
