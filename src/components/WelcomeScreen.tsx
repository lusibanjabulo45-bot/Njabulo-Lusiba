import {Loader2, Mail, RotateCcw} from 'lucide-react';
import {SIBATUNE_FEATHER_TRANSPARENT} from './PremiumALogo';

interface WelcomeScreenProps {
  loading?: boolean;
  errorMessage?: string | null;
  onGoogleLogin: () => void;
  onRetryGoogle?: () => void;
  onEmailLogin: () => void;
}

export function WelcomeScreen({
  loading = false,
  errorMessage = null,
  onGoogleLogin,
  onRetryGoogle,
  onEmailLogin,
}: WelcomeScreenProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to SibaTune"
      className="fixed inset-0 z-[95] flex flex-col items-center justify-between bg-black px-6 pt-16 pb-10 text-white"
    >
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="h-32 w-32 select-none sm:h-36 sm:w-36">
          <img
            src={SIBATUNE_FEATHER_TRANSPARENT}
            alt="SibaTune"
            draggable={false}
            className="h-full w-full object-contain"
          />
        </div>

        <h1 className="font-numbers mt-7 text-[30px] font-extrabold leading-tight tracking-tight text-white">
          Welcome to <span className="text-white">Siba</span>
          <span className="text-[#FFC107]">Tune</span>
        </h1>
        <p className="mt-2.5 max-w-xs text-[15px] leading-relaxed text-[#A1A1AA]">
          Stream fresh drops, early album previews, and crisp offline music.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-3">
        {errorMessage && (
          <div
            role="alert"
            className="flex flex-col items-center gap-2.5 rounded-2xl border border-[#FFC107]/45 bg-[#18140C] px-4 py-3.5 text-center"
          >
            <p className="text-[13.5px] font-semibold text-[#F8E7B9]">{errorMessage}</p>
            <button
              type="button"
              disabled={loading}
              onClick={onRetryGoogle ?? onGoogleLogin}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-[#FFC107]/70 bg-black px-4 text-xs font-bold text-[#FFC107] transition hover:bg-[#FFC107] hover:text-black active:scale-95 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Try Again</span>
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={onGoogleLogin}
          className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full bg-white px-5 text-[15px] font-bold text-black transition hover:bg-white/90 active:scale-[0.99] disabled:opacity-75"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin text-black" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={onEmailLogin}
          className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-[#FFC107] px-5 text-[15px] font-bold text-black transition hover:bg-[#FFD038] active:scale-[0.99] disabled:opacity-60"
        >
          <Mail className="h-5 w-5" strokeWidth={2.2} />
          <span>Continue with Email</span>
        </button>
      </div>
    </div>
  );
}
