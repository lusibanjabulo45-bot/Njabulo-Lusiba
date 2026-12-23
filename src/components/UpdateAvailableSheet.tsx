import {Check, RefreshCw} from 'lucide-react';
import type {AppConfig} from '../config/appConfig';
import {SIBATUNE_FEATHER_TRANSPARENT} from './PremiumALogo';

interface UpdateAvailableSheetProps {
  isOpen: boolean;
  config: AppConfig;
  forced: boolean;
  laterCount: number;
  maxLater: number;
  onUpdateNow: () => void;
  onLater: () => void;
}

export function UpdateAvailableSheet({
  isOpen,
  config,
  forced,
  laterCount,
  maxLater,
  onUpdateNow,
  onLater,
}: UpdateAvailableSheetProps) {
  if (!isOpen) return null;

  const displayVersion = config.latestVersion.replace(/^v/i, '');
  const whatsNew =
    config.whatsNew && config.whatsNew.length > 0
      ? config.whatsNew
      : ['Faster loading', 'New live cards', 'Bug fixes'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Update Available v${displayVersion}`}
      className="fixed inset-0 z-[185] flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-[28px] border-t border-[#FFC107]/45 bg-[#0A0A0A] px-6 pt-5 pb-7 text-white sm:rounded-[28px] sm:border">
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-white/25 sm:hidden" />

        <div className="flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#FFC107]/45 bg-black">
            <img
              src={SIBATUNE_FEATHER_TRANSPARENT}
              alt="SibaTune"
              className="h-14 w-14 object-contain"
            />
          </div>

          <h2 className="font-numbers mt-4 text-[22px] font-black text-white">
            Update Available <span className="text-[#FFC107]">v{displayVersion}</span>
          </h2>
          <p className="mt-1 text-[13px] text-[#A1A1AA]">
            {forced
              ? 'This update is required to keep using SibaTune.'
              : 'Your account, Premium, likes, and uploads stay safe.'}
          </p>
        </div>

        {/* What's New checklist */}
        <div className="mt-5 rounded-[18px] border border-[#1E1E1E] bg-[#121212] p-4">
          <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#FFC107]">
            What&apos;s New
          </p>
          <ul className="space-y-2.5">
            {whatsNew.map((line) => (
              <li key={line} className="flex items-center gap-2.5 text-[14px] font-semibold text-white">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFC107] text-black">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onUpdateNow}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#FFC107] px-5 text-[15px] font-black text-black transition hover:bg-[#FFD038] active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
            <span>Update Now</span>
          </button>

          {!forced && (
            <button
              type="button"
              onClick={onLater}
              className="flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#1C1C1E] px-5 text-[14px] font-semibold text-[#A1A1AA] transition hover:bg-[#2C2C2E] hover:text-white active:scale-[0.98]"
            >
              Later{laterCount > 0 ? ` (${maxLater - laterCount} left)` : ''}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
