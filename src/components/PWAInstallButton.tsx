import {Download, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'button' | 'row';
}

export function PWAInstallButton({variant = 'button'}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'row' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="flex w-full items-center justify-between text-left active:opacity-70"
        >
          <span className="text-[19px] font-bold text-[#FFC107]">Install SibaTune App</span>
          <Download className="h-5 w-5 text-[#FFC107]" strokeWidth={2.2} />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#FFC107] px-4 py-2.5 text-[13px] font-black uppercase tracking-wider text-black transition hover:bg-[#FFD038] active:scale-[0.99]"
        >
          <Download className="h-4 w-4" strokeWidth={2.5} />
          <span>Install SibaTune App</span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install SibaTune"
          onClick={() => setShowGuide(false)}
          className="fixed inset-0 z-[160] flex items-end justify-center bg-black/80 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-t-[24px] bg-[#121212] p-6 text-white sm:rounded-[24px]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-black tracking-tight text-white">
                Install SibaTune
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C1C1E] text-white transition active:scale-95"
              >
                <X className="h-4 w-4" strokeWidth={2.4} />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-[15px] leading-relaxed text-[#D4D4D8]">
                <li>
                  1. Open SibaTune in <span className="font-bold text-white">Safari</span>.
                </li>
                <li>
                  2. Tap the <span className="font-bold text-white">Share</span> button at the bottom.
                </li>
                <li>
                  3. Tap <span className="font-bold text-white">Add to Home Screen</span>, then{' '}
                  <span className="font-bold text-[#FFC107]">Add</span>.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-[15px] leading-relaxed text-[#D4D4D8]">
                <li>
                  1. Open the published <span className="font-bold text-white">SibaTune</span> link in{' '}
                  <span className="font-bold text-white">Chrome</span>.
                </li>
                <li>
                  2. Tap the <span className="font-bold text-white">3-dot menu (⋮)</span> in the top right.
                </li>
                <li>
                  3. Tap <span className="font-bold text-white">Install app</span> or{' '}
                  <span className="font-bold text-[#FFC107]">Add to Home screen</span>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-white text-[14px] font-black uppercase tracking-wider text-black transition active:scale-[0.99]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
