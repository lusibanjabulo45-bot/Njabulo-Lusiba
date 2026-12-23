import {useEffect, useState} from 'react';
import {FlatFeatherMark, SIBATUNE_FEATHER_TRANSPARENT} from './PremiumALogo';

interface CoverArtworkProps {
  coverDataUrl?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  highRes?: boolean;
  priority?: boolean;
  watermarkSize?: 'xs' | 'sm' | 'md';
  showWatermark?: boolean;
}

export function isDefaultFeatherCover(coverDataUrl?: string): boolean {
  const trimmed = (coverDataUrl || '').trim();
  return (
    !trimmed ||
    trimmed === '/assets/sibatune-feather-logo.jpg' ||
    trimmed === '/assets/sibatune-feather-1080.jpg' ||
    trimmed === SIBATUNE_FEATHER_TRANSPARENT
  );
}

export function upgradeToHdCover(src?: string, highRes = false): string {
  const trimmed = (src || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('mzstatic.com') && /\d+x\d+bb/i.test(trimmed)) {
    return trimmed.replace(/\d+x\d+bb/gi, highRes ? '2160x2160bb' : '1080x1080bb');
  }
  return trimmed;
}

/**
 * Default cover: pure solid BLACK (#000000) square + BIG (70%) exact feather image (double thin gold rings).
 * Zero gradient, zero glow, zero halo, zero shine, zero blur, zero shadow.
 */
export function DefaultFeatherCover({
  alt,
  className = '',
}: {
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-black ${className}`}
    >
      <FlatFeatherMark title={alt} className="h-[70%] w-[70%] shrink-0" />
    </div>
  );
}

export function CoverArtwork({
  coverDataUrl,
  alt,
  className = '',
  imgClassName = 'object-cover',
  highRes = false,
  priority = false,
}: CoverArtworkProps) {
  const [imgError, setImgError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setImgError(false);
    setLoaded(false);
  }, [coverDataUrl]);

  if (isDefaultFeatherCover(coverDataUrl) || imgError) {
    return <DefaultFeatherCover alt={alt} className={className} />;
  }

  const resolvedSrc = upgradeToHdCover(coverDataUrl, highRes);

  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="animate-skeleton-gold absolute inset-0"
        />
      )}
      <img
        src={resolvedSrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setImgError(true)}
        className={`block h-full w-full transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
      />
    </div>
  );
}
