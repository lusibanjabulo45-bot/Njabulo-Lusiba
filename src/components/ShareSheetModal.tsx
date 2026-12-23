import {Check, Copy, ExternalLink, Lock, Share2, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {Song} from '../types/music';
import {
  buildReleasedShareText,
  buildReleasedShareUrl,
  formatReleaseCountdown,
  formatReleaseDisplay,
  isSongScheduledLocked,
} from '../utils/releaseUtils';
import {CoverArtwork} from './CoverArtwork';

interface ShareSheetModalProps {
  song: Song | null;
  onClose: () => void;
  onNotice: (msg: string) => void;
}

export function ShareSheetModal({song, onClose, onNotice}: ShareSheetModalProps) {
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const locked = song ? isSongScheduledLocked(song, nowMs) : false;

  useEffect(() => {
    if (!song || !song.releaseAtMs || song.releaseAtMs <= Date.now()) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [song]);

  if (!song) return null;

  const shareUrl = buildReleasedShareUrl(song);
  const fullShareText = buildReleasedShareText(song);
  const releaseLabel = formatReleaseDisplay(song);

  const handleCopy = async () => {
    if (locked) return;
    try {
      await navigator.clipboard.writeText(fullShareText);
      setCopied(true);
      onNotice('Song link copied to clipboard!');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotice(`Share link: ${shareUrl}`);
    }
  };

  const handleNativeShare = async () => {
    if (locked) return;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${song.title} - ${song.artist}`,
          text: fullShareText,
          url: shareUrl,
        });
        onClose();
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    await handleCopy();
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullShareText)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl,
  )}&quote=${encodeURIComponent(fullShareText)}`;

  const handleTikTokCopy = () => {
    if (locked) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(fullShareText).catch(() => {});
    }
    onNotice('Caption & link copied — paste in your TikTok post!');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${song.title}`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0C0C0C] p-5 text-white gold-glow sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <h2 className="text-base font-extrabold tracking-wide text-[#F5BE3F]">SHARE SONG</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Share"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black text-white/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Song Preview with Watermarked Cover */}
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-black p-3">
          <CoverArtwork
            coverDataUrl={song.coverDataUrl}
            alt={song.title}
            watermarkSize="sm"
            className="h-14 w-14 shrink-0 rounded-lg"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-white">{song.title}</p>
            <p className="truncate text-xs text-white/65">{song.artist}</p>
            <p className="mt-1 truncate text-[11px] font-bold text-[#FFD700]">SibaTune</p>
          </div>
        </div>

        {locked && song.releaseAtMs ? (
          <div className="mt-4 rounded-2xl border border-[#FFD700]/45 bg-[#151006] p-4 text-center">
            <Lock className="mx-auto h-7 w-7 text-[#FFD700]" />
            <p className="mt-2 text-sm font-extrabold text-[#FFD700]">
              🔒 Coming Soon - Share available on {releaseLabel}
            </p>
            <p className="mt-1 font-mono-tabular text-xs font-bold text-[#FFD700]">
              Unlocks in {formatReleaseCountdown(song.releaseAtMs, nowMs)}
            </p>
          </div>
        ) : (
          <>
            <p className="mt-3 break-words rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-white/85">
              {fullShareText}
            </p>

            {/* Social Share Targets */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#22C55E]/50 bg-[#0A1D10] px-3 py-2 text-xs font-extrabold text-[#4ADE80] hover:bg-[#22C55E]/20"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>

              <a
                href="https://www.tiktok.com/upload"
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleTikTokCopy}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#FFD700]/50 bg-[#141006] px-3 py-2 text-xs font-extrabold text-[#FFD700] hover:bg-[#FFD700]/20"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>TikTok</span>
              </a>

              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#3B82F6]/50 bg-[#081326] px-3 py-2 text-xs font-extrabold text-[#60A5FA] hover:bg-[#3B82F6]/20"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Facebook</span>
              </a>

              <button
                type="button"
                onClick={handleCopy}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F5BE3F]/60 bg-black px-3 py-2 text-xs font-extrabold text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied ✓' : 'Copy Link'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleNativeShare}
              className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
            >
              <Share2 className="h-4 w-4" />
              <span>SHARE VIA DEVICE</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
