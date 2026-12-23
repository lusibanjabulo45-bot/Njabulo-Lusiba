import {FlatFeatherMark} from './PremiumALogo';

export interface PremiumToastData {
  id: number;
  title: string;
  subtitle?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

interface PremiumToastProps {
  toast: PremiumToastData | null;
  onDismiss: () => void;
  durationMs?: number;
}

export function PremiumToast({toast, onDismiss, durationMs = 4000}: PremiumToastProps) {
  if (!toast) return null;

  return (
    <div
      key={toast.id}
      role="alert"
      aria-live="polite"
      className="animate-toast-bounce pointer-events-none fixed top-4 left-4 right-4 z-[90] mx-auto max-w-md"
    >
      {/* Thin gold gradient border wrapper */}
      <div className="pointer-events-auto rounded-[16px] bg-gradient-to-r from-[#FFF0A6]/85 via-[#FFD700] to-[#9E7312]/90 p-[1px] shadow-[0_0_24px_rgba(255,215,0,0.38),0_14px_34px_rgba(0,0,0,0.88)]">
        <div className="relative overflow-hidden rounded-[15px] bg-[#0B0B0B]/90 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-3.5 py-2.5">
            {/* Left: 40px Flat Feather Logo */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black">
              <FlatFeatherMark className="h-8 w-8 shrink-0" />
            </div>

            {/* Center: White bold title + Grey subtitle */}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-extrabold leading-tight text-white">
                {toast.title}
              </p>
              {toast.subtitle && (
                <p className="mt-0.5 line-clamp-2 text-[11px] font-medium leading-snug text-[#A1A1AA]">
                  {toast.subtitle}
                </p>
              )}
            </div>

            {/* Right: Optional Try Again gold pill + Dismiss grey text */}
            <div className="flex shrink-0 flex-col items-end gap-1">
              {toast.onRetry && (
                <button
                  type="button"
                  onClick={() => {
                    const cb = toast.onRetry;
                    onDismiss();
                    cb?.();
                  }}
                  className="rounded-full bg-gradient-to-r from-[#FFE066] via-[#FFD700] to-[#D49818] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-black shadow-[0_0_12px_rgba(255,215,0,0.4)] transition hover:brightness-105 active:scale-95"
                >
                  {toast.retryLabel || 'Try Again'}
                </button>
              )}
              <button
                type="button"
                onClick={onDismiss}
                className="px-1 py-0.5 text-[11px] font-semibold text-[#8E8E93] transition hover:text-white active:scale-95"
              >
                Dismiss
              </button>
            </div>
          </div>

          {/* 4s animated gold progress line */}
          <div className="h-[2px] w-full bg-white/10">
            <div
              className="animate-toast-progress h-full origin-left bg-gradient-to-r from-[#D49818] via-[#FFD700] to-[#FFF0A6] shadow-[0_0_8px_rgba(255,215,0,0.75)]"
              style={{animationDuration: `${durationMs}ms`}}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
