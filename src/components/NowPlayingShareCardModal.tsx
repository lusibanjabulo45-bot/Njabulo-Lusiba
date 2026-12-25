import {Download, Share2, X} from 'lucide-react';
import {useCallback, useState} from 'react';
import type {Song} from '../types/music';
import {buildReleasedShareText, buildReleasedShareUrl} from '../utils/releaseUtils';
import {CoverArtwork, isDefaultFeatherCover, upgradeToHdCover} from './CoverArtwork';
import {SIBATUNE_FEATHER_TRANSPARENT} from './PremiumALogo';

interface NowPlayingShareCardModalProps {
  song: Song | null;
  onClose: () => void;
  onNotice: (msg: string) => void;
  onMoreOptions?: (song: Song) => void;
}

function loadImage(src: string, crossOrigin = true): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin && !src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  lines.push(current);
  const consumed = lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (consumed < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[lines.length - 1] = `${last.trimEnd()}…`;
  }
  return lines.slice(0, maxLines);
}

function sanitizeFileSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'song'
  );
}

async function generateShareCardPngBlob(song: Song): Promise<Blob> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Pure black background with subtle warm gold ambient vignette
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, 420, 40, width / 2, 420, 680);
  glow.addColorStop(0, 'rgba(255, 193, 7, 0.20)');
  glow.addColorStop(0.55, 'rgba(255, 193, 7, 0.05)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 48);
  ctx.fillStyle = '#0A0A0A';
  ctx.fill();
  ctx.lineWidth = 3;
  const borderGrad = ctx.createLinearGradient(48, 48, width - 48, height - 48);
  borderGrad.addColorStop(0, 'rgba(255, 215, 0, 0.72)');
  borderGrad.addColorStop(0.5, 'rgba(255, 193, 7, 0.24)');
  borderGrad.addColorStop(1, 'rgba(255, 215, 0, 0.68)');
  ctx.strokeStyle = borderGrad;
  ctx.stroke();

  // Inner subtle hairline border
  drawRoundedRect(ctx, 64, 64, width - 128, height - 128, 38);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.stroke();

  // Load SibaTune feather logo
  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await loadImage(SIBATUNE_FEATHER_TRANSPARENT, false);
  } catch {
    logoImg = null;
  }

  // Top header: feather + SibaTune wordmark
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const brandFont = '800 44px "Sora", "Outfit", system-ui, -apple-system, sans-serif';
  ctx.font = brandFont;
  const sibaW = ctx.measureText('Siba').width;
  const tuneW = ctx.measureText('Tune').width;
  const logoSize = 64;
  const headerGap = 18;
  const totalBrandW = (logoImg ? logoSize + headerGap : 0) + sibaW + tuneW;
  let hx = (width - totalBrandW) / 2;
  const hy = 136;

  if (logoImg) {
    ctx.drawImage(logoImg, hx, hy - logoSize / 2, logoSize, logoSize);
    hx += logoSize + headerGap;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Siba', hx, hy + 2);
  ctx.fillStyle = '#FFC107';
  ctx.fillText('Tune', hx + sibaW, hy + 2);

  // Sharp square artwork container
  const coverSize = 720;
  const coverX = (width - coverSize) / 2;
  const coverY = 228;

  ctx.save();
  drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, 36);
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.clip();

  let drewCover = false;
  if (!isDefaultFeatherCover(song.coverDataUrl)) {
    try {
      const hdSrc = upgradeToHdCover(song.coverDataUrl, true);
      const coverImg = await loadImage(hdSrc, true);
      const imgRatio = coverImg.naturalWidth / Math.max(1, coverImg.naturalHeight);
      let sx = 0;
      let sy = 0;
      let sw = coverImg.naturalWidth;
      let sh = coverImg.naturalHeight;
      if (imgRatio > 1) {
        sw = sh;
        sx = (coverImg.naturalWidth - sw) / 2;
      } else if (imgRatio < 1) {
        sh = sw;
        sy = (coverImg.naturalHeight - sh) / 2;
      }
      ctx.drawImage(coverImg, sx, sy, sw, sh, coverX, coverY, coverSize, coverSize);
      drewCover = true;
    } catch {
      drewCover = false;
    }
  }

  if (!drewCover) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(coverX, coverY, coverSize, coverSize);
    if (logoImg) {
      const fallbackSize = coverSize * 0.64;
      ctx.drawImage(
        logoImg,
        coverX + (coverSize - fallbackSize) / 2,
        coverY + (coverSize - fallbackSize) / 2,
        fallbackSize,
        fallbackSize,
      );
    }
  }
  ctx.restore();

  // Crisp gold border around cover
  drawRoundedRect(ctx, coverX, coverY, coverSize, coverSize, 36);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 193, 7, 0.5)';
  ctx.stroke();

  // Song title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px "Sora", "Outfit", system-ui, -apple-system, sans-serif';
  const titleLines = wrapCanvasText(ctx, song.title, width - 190, 2);
  let textY = 1004;
  for (const line of titleLines) {
    ctx.fillText(line, width / 2, textY);
    textY += 66;
  }

  // Artist name
  ctx.fillStyle = '#FFC107';
  ctx.font = '700 34px "Sora", "Outfit", system-ui, -apple-system, sans-serif';
  const artistLines = wrapCanvasText(ctx, song.artist || 'SibaTune Artist', width - 190, 1);
  ctx.fillText(artistLines[0], width / 2, Math.max(textY + 6, 1084));

  // Bottom divider & exact label "Now playing on SibaTune"
  ctx.strokeStyle = 'rgba(255, 193, 7, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 210, 1186);
  ctx.lineTo(width / 2 + 210, 1186);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = '600 28px "Sora", "Outfit", system-ui, -apple-system, sans-serif';
  ctx.fillText('Now playing on SibaTune', width / 2, 1214);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export share card PNG'));
    }, 'image/png');
  });
}

export function NowPlayingShareCardModal({
  song,
  onClose,
  onNotice,
  onMoreOptions,
}: NowPlayingShareCardModalProps) {
  const [busyAction, setBusyAction] = useState<'share' | 'download' | null>(null);

  const handleDownload = useCallback(async () => {
    if (!song || busyAction) return;
    setBusyAction('download');
    try {
      const blob = await generateShareCardPngBlob(song);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sibatune-${sanitizeFileSlug(song.title)}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotice('Share card downloaded');
    } catch {
      onNotice('Could not create share card image');
    } finally {
      setBusyAction(null);
    }
  }, [song, busyAction, onNotice]);

  const handleShare = useCallback(async () => {
    if (!song || busyAction) return;
    setBusyAction('share');
    const shareUrl = buildReleasedShareUrl(song);
    const shareText = `Now playing on SibaTune: ${song.title} — ${song.artist}`;
    try {
      const blob = await generateShareCardPngBlob(song);
      const file = new File([blob], `sibatune-${sanitizeFileSlug(song.title)}.png`, {
        type: 'image/png',
      });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({files: [file]}) &&
        typeof navigator.share === 'function'
      ) {
        await navigator.share({
          files: [file],
          title: `${song.title} - ${song.artist}`,
          text: shareText,
        });
        onClose();
        return;
      }

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `${song.title} - ${song.artist}`,
          text: buildReleasedShareText(song),
          url: shareUrl,
        });
        onClose();
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        onNotice('Share link copied to clipboard');
      } else {
        onNotice('Use Download to save and share this card');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      onNotice('Could not open share sheet — try Download');
    } finally {
      setBusyAction(null);
    }
  }, [song, busyAction, onClose, onNotice]);

  if (!song) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Now playing on SibaTune share card"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[360px] space-y-4"
      >
        {/* Visual Preview Card */}
        <div className="relative overflow-hidden rounded-3xl border border-[#FFC107]/55 bg-[#0A0A0A] p-5 shadow-[0_24px_80px_rgba(255,193,7,0.16)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-[#FFC107]/15 blur-3xl"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3.5 right-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white/80 transition hover:border-[#FFC107]/60 hover:text-[#FFD700]"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Brand Header */}
          <div className="relative flex items-center justify-center gap-2 pb-4">
            <img
              src={SIBATUNE_FEATHER_TRANSPARENT}
              alt="SibaTune"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <span className="text-[19px] font-extrabold tracking-tight text-white">
              Siba<span className="text-[#FFC107]">Tune</span>
            </span>
          </div>

          {/* Sharp Song Cover */}
          <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-2xl border border-[#FFC107]/40 bg-black">
            <CoverArtwork
              coverDataUrl={song.coverDataUrl}
              alt={song.title}
              highRes
              priority
              className="h-full w-full"
            />
          </div>

          {/* Song Details */}
          <div className="relative mt-4 text-center">
            <p className="line-clamp-2 text-lg leading-tight font-extrabold text-white">
              {song.title}
            </p>
            <p className="mt-1 truncate text-sm font-bold text-[#FFC107]">
              {song.artist}
            </p>
            <div className="mx-auto mt-3.5 h-px w-36 bg-[#FFC107]/30" />
            <p className="mt-2.5 text-xs font-semibold tracking-wide text-white/80">
              Now playing on SibaTune
            </p>
          </div>
        </div>

        {/* Action Buttons: Share, Download, Close */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleShare()}
            className="flex h-12 items-center justify-center gap-1.5 rounded-xl bg-[#FFC107] text-xs font-extrabold text-black transition hover:bg-[#FFD700] active:scale-[0.97] disabled:opacity-60"
          >
            <Share2 className="h-4 w-4" />
            <span>{busyAction === 'share' ? 'Sharing…' : 'Share'}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleDownload()}
            className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[#FFC107]/55 bg-[#121212] text-xs font-extrabold text-[#FFD700] transition hover:bg-[#1B170A] active:scale-[0.97] disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>{busyAction === 'download' ? 'Saving…' : 'Download'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#121212] text-xs font-bold text-white/85 transition hover:border-white/35 hover:text-white active:scale-[0.97]"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
          </button>
        </div>

        {onMoreOptions && (
          <button
            type="button"
            onClick={() => {
              const target = song;
              onClose();
              onMoreOptions(target);
            }}
            className="mx-auto block text-[11px] font-semibold text-white/55 underline-offset-2 transition hover:text-[#FFC107] hover:underline"
          >
            More link share options
          </button>
        )}
      </div>
    </div>
  );
}
