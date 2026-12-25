import {CoverArtwork} from './CoverArtwork';

interface AudiobookCoverProps {
  title: string;
  author?: string;
  coverDataUrl?: string;
  isMakhedama?: boolean;
  isLocked?: boolean;
  status?: string;
  topLabel?: string;
  className?: string;
}

/**
 * Hardcover black-and-gold audiobook cover:
 * - Narrow tall aspect ratio (120:174)
 * - Thin left spine with 2 small horizontal gold bands
 * - Hairline double gold border frame with delicate scrolled corner ornaments
 * - Small crisp title at top inside frame
 * - Open book emblem: feather quill for released books (NO lock), padlock ONLY when isLocked is true
 * - Small crisp author name at bottom inside frame
 */
export function AudiobookCover({
  title,
  author,
  coverDataUrl,
  isMakhedama = false,
  isLocked = false,
  status,
  topLabel,
  className = '',
}: AudiobookCoverProps) {
  const normalizedTitle = (title || '').trim();
  const displayTitle = normalizedTitle.toUpperCase() || 'AUDIOBOOK';
  const displayAuthor = (author || '').trim().toUpperCase();
  const showOrnateBookCover =
    isMakhedama || displayTitle === 'MAKHEDAMA' || !coverDataUrl;
  const isExplicitlyReleased = (status || '').trim().toLowerCase() === 'released';
  const showLockIcon = !isExplicitlyReleased && Boolean(isLocked);

  const isLongTitle = displayTitle.length > 12;
  const titleFontSize = isLongTitle ? 12.6 : displayTitle.length > 9 ? 14.0 : 15.8;

  return (
    <div
      className={`relative aspect-[120/174] select-none overflow-hidden rounded-[3px] bg-[#0F0F0D] shadow-[0_6px_16px_rgba(0,0,0,0.82)] ${className}`}
    >
      {showOrnateBookCover ? (
        <svg
          viewBox="0 0 120 174"
          className="block h-full w-full"
          role="img"
          aria-label={`${title}${author ? ` by ${author}` : ''}`}
        >
          <defs>
            <linearGradient id="book-board-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#181714" />
              <stop offset="50%" stopColor="#0E0E0C" />
              <stop offset="100%" stopColor="#14120E" />
            </linearGradient>
            <linearGradient id="book-spine-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#060605" />
              <stop offset="38%" stopColor="#26231C" />
              <stop offset="70%" stopColor="#13120F" />
              <stop offset="100%" stopColor="#080706" />
            </linearGradient>
          </defs>

          {/* Outer matte black book background */}
          <rect x="0" y="0" width="120" height="174" rx="2.5" fill="url(#book-board-grad)" />

          {/* Thin left hardcover spine */}
          <rect x="0" y="0" width="9" height="174" fill="url(#book-spine-grad)" />
          {/* Spine vertical crease highlight */}
          <line x1="9" y1="0" x2="9" y2="174" stroke="#3B3528" strokeWidth="0.65" strokeOpacity="0.85" />
          <line x1="9.7" y1="0" x2="9.7" y2="174" stroke="#000000" strokeWidth="0.8" strokeOpacity="0.9" />

          {/* Two small horizontal thin gold spine bands (top & bottom) */}
          <line x1="0" y1="26" x2="9" y2="26" stroke="#C8A252" strokeWidth="0.85" strokeOpacity="0.78" />
          <line x1="0" y1="28.2" x2="9" y2="28.2" stroke="#C8A252" strokeWidth="0.55" strokeOpacity="0.55" />
          <line x1="0" y1="145.8" x2="9" y2="145.8" stroke="#C8A252" strokeWidth="0.55" strokeOpacity="0.55" />
          <line x1="0" y1="148" x2="9" y2="148" stroke="#C8A252" strokeWidth="0.85" strokeOpacity="0.78" />

          {/* Subtle right edge bevel */}
          <rect x="118.4" y="0" width="1.6" height="174" fill="#000000" opacity="0.55" />
          {/* Hairline outer book rim */}
          <rect
            x="0.35"
            y="0.35"
            width="119.3"
            height="173.3"
            rx="2.3"
            fill="none"
            stroke="#5E4D2B"
            strokeWidth="0.6"
            opacity="0.7"
          />

          {/* Thin double gold line frame inside front cover */}
          <rect
            x="14.5"
            y="7.5"
            width="99.5"
            height="159"
            fill="none"
            stroke="#CFA957"
            strokeWidth="0.85"
            opacity="0.85"
          />
          <rect
            x="17.3"
            y="10.3"
            width="93.9"
            height="153.4"
            fill="none"
            stroke="#B48E42"
            strokeWidth="0.5"
            opacity="0.72"
          />

          {/* Small ornate scrolled corner flourishes (all 4 corners) */}
          {/* Top-Left */}
          <g stroke="#CFA957" strokeWidth="0.7" fill="none" opacity="0.9">
            <path d="M17.3 19.3 C17.3 14.5 19.8 12.2 24.5 12.2" />
            <path d="M19.5 16 C21.2 14.2 22.8 13.8 25.3 14" />
            <circle cx="20.4" cy="13.4" r="0.75" fill="#CFA957" stroke="none" />
            <path d="M14.5 15.5 H17.3 M22.5 7.5 V10.3" />
          </g>
          {/* Top-Right */}
          <g stroke="#CFA957" strokeWidth="0.7" fill="none" opacity="0.9" transform="translate(128.5,0) scale(-1,1)">
            <path d="M17.3 19.3 C17.3 14.5 19.8 12.2 24.5 12.2" />
            <path d="M19.5 16 C21.2 14.2 22.8 13.8 25.3 14" />
            <circle cx="20.4" cy="13.4" r="0.75" fill="#CFA957" stroke="none" />
            <path d="M14.5 15.5 H17.3 M22.5 7.5 V10.3" />
          </g>
          {/* Bottom-Left */}
          <g stroke="#CFA957" strokeWidth="0.7" fill="none" opacity="0.9" transform="translate(0,174) scale(1,-1)">
            <path d="M17.3 19.3 C17.3 14.5 19.8 12.2 24.5 12.2" />
            <path d="M19.5 16 C21.2 14.2 22.8 13.8 25.3 14" />
            <circle cx="20.4" cy="13.4" r="0.75" fill="#CFA957" stroke="none" />
            <path d="M14.5 15.5 H17.3 M22.5 7.5 V10.3" />
          </g>
          {/* Bottom-Right */}
          <g stroke="#CFA957" strokeWidth="0.7" fill="none" opacity="0.9" transform="translate(128.5,174) scale(-1,-1)">
            <path d="M17.3 19.3 C17.3 14.5 19.8 12.2 24.5 12.2" />
            <path d="M19.5 16 C21.2 14.2 22.8 13.8 25.3 14" />
            <circle cx="20.4" cy="13.4" r="0.75" fill="#CFA957" stroke="none" />
            <path d="M14.5 15.5 H17.3 M22.5 7.5 V10.3" />
          </g>

          {/* Optional subtle label above non-Makhedama titles */}
          {topLabel && !isMakhedama && displayTitle !== 'MAKHEDAMA' && (
            <text
              x="64.25"
              y="26"
              textAnchor="middle"
              fill="#B99242"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontSize="5.2"
              fontWeight="600"
              letterSpacing="1.4"
            >
              {topLabel.toUpperCase()}
            </text>
          )}

          {/* Title at top inside frame — MAKHEDAMA strictly 1 line; longer titles wrap cleanly */}
          {displayTitle.length > 11 && !isMakhedama ? (
            (() => {
              const words = displayTitle.split(/\s+/);
              const lines: string[] = [];
              let current = '';
              for (const w of words) {
                if (!current) {
                  current = w;
                } else if ((current + ' ' + w).length <= 12) {
                  current += ' ' + w;
                } else {
                  lines.push(current);
                  current = w;
                }
              }
              if (current) lines.push(current);
              const startY = lines.length >= 3 ? 34 : 38;
              return lines.slice(0, 3).map((line, i) => (
                <text
                  key={`${line}-${i}`}
                  x="64.25"
                  y={startY + i * 11.5}
                  textAnchor="middle"
                  fill="#DCB65D"
                  fontFamily="'Barlow Condensed', 'Oswald', system-ui, sans-serif"
                  fontSize="11.2"
                  fontWeight="700"
                  letterSpacing="0.4"
                >
                  {line}
                </text>
              ));
            })()
          ) : (
            <text
              x="64.25"
              y="42"
              textAnchor="middle"
              fill="#DCB65D"
              fontFamily="'Barlow Condensed', 'Oswald', system-ui, sans-serif"
              fontSize={titleFontSize}
              fontWeight="700"
              letterSpacing="0.4"
              textLength={displayTitle.length >= 8 ? 82 : undefined}
              lengthAdjust={displayTitle.length >= 8 ? 'spacingAndGlyphs' : undefined}
            >
              {displayTitle}
            </text>
          )}

          {/* Tall thin-outlined gold Open Book + small Padlock emblem (center) */}
          <g transform="translate(64.25, 86)">
            {/* Outer book cover outline */}
            <path
              d="M -27 -24.5 C -17.5 -25.8 -8.2 -23.4 0 -17.2 C 8.2 -23.4 17.5 -25.8 27 -24.5 L 27 20.5 C 17 19 8.2 21.3 0 26.8 C -8.2 21.3 -17 19 -27 20.5 Z"
              fill="none"
              stroke="#D8B158"
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            {/* Inner page edge outline */}
            <path
              d="M -23.5 -21.2 C -15.5 -22.2 -7.4 -20 0 -14.2 C 7.4 -20 15.5 -22.2 23.5 -21.2 L 23.5 16.8 C 15.2 15.6 7.4 17.8 0 22.8 C -7.4 17.8 -15.2 15.6 -23.5 16.8 Z"
              fill="#0F0F0D"
              stroke="#D8B158"
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
            {/* Thin side page stack lines */}
            <path
              d="M -27 20.5 C -16.8 22.5 -8.2 24.4 0 28.4 C 8.2 24.4 16.8 22.5 27 20.5"
              fill="none"
              stroke="#B89140"
              strokeWidth="0.95"
              strokeLinecap="round"
            />
            {/* Subtle center spine crease */}
            <line
              x1="0"
              y1="-14.2"
              x2="0"
              y2="22.8"
              stroke="#D8B158"
              strokeWidth="0.7"
              opacity="0.38"
            />

            {showLockIcon ? (
              /* Centered padlock — ONLY for Upcoming / unreleased / locked preview books */
              <>
                <path
                  d="M -6.2 -1.2 V -6.2 C -6.2 -9.7 -3.4 -12.4 0 -12.4 C 3.4 -12.4 6.2 -9.7 6.2 -6.2 V -1.2"
                  fill="none"
                  stroke="#D8B158"
                  strokeWidth="2.55"
                  strokeLinecap="round"
                />
                <rect
                  x="-9.8"
                  y="-2.2"
                  width="19.6"
                  height="16.2"
                  rx="2.6"
                  fill="#D8B158"
                />
                <circle cx="0" cy="4.4" r="1.95" fill="#10100E" />
                <path d="M -0.9 5.5 L -1.45 10.1 H 1.45 L 0.9 5.5 Z" fill="#10100E" />
              </>
            ) : (
              /* Centered gold feather quill — for ALL released audiobooks (NO lock icon) */
              <g transform="translate(0, 1)">
                <path
                  d="M 11.5 -12.5 C 4.5 -12.2 -3.2 -7.2 -7.4 1.2 L -11.5 11.2 L -9.6 11.8 L -6.2 4.6 C -0.4 4.2 6.8 -0.8 10.2 -7.5 C 11 -9.2 11.4 -10.9 11.5 -12.5 Z"
                  fill="#D8B158"
                />
                <path
                  d="M -8.6 8.2 C -2.8 1.5 3.6 -4.6 9.6 -10.4"
                  fill="none"
                  stroke="#10100E"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                <line
                  x1="1.2"
                  y1="0.8"
                  x2="5.6"
                  y2="-0.2"
                  stroke="#10100E"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
                <line
                  x1="4.4"
                  y1="-3.4"
                  x2="8.4"
                  y2="-4.3"
                  stroke="#10100E"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              </g>
            )}
          </g>

          {/* Small crisp author name at bottom inside frame — ~8px at 82px width */}
          <text
            x="64.25"
            y="149"
            textAnchor="middle"
            fill="#CFA957"
            fontFamily="'Barlow Condensed', 'Oswald', system-ui, sans-serif"
            fontSize="11.5"
            fontWeight="600"
            letterSpacing="0.7"
          >
            {displayAuthor || 'SIBATUNE'}
          </text>
        </svg>
      ) : (
        <CoverArtwork
          coverDataUrl={coverDataUrl}
          alt={title}
          priority={isMakhedama}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
