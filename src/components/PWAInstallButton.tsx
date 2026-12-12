import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[40px] whitespace-nowrap shrink-0 rounded-lg border border-[#F5BE3F] bg-black px-3 py-1.5 text-xs font-bold tracking-wider text-[#F5BE3F] transition hover:bg-[#F5BE3F]/15"
      >
        INSTALL APP
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[40px] whitespace-nowrap shrink-0 rounded-lg border border-[#F5BE3F]/75 bg-black px-3 py-1.5 text-xs font-bold tracking-wider text-[#F5BE3F] transition hover:border-[#F5BE3F] hover:bg-[#F5BE3F]/15"
        >
          INSTALL ON PHONE
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
            <div className="w-full max-w-sm rounded-2xl border border-[#F5BE3F] bg-[#0D0D0D] p-6 gold-glow">
              <h3 className="text-xl font-bold tracking-wide text-[#F5BE3F]">
                SAVE AYBULLO TO PHONE
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-white">
                1. Tap the <span className="font-semibold text-[#F5BE3F]">Share</span> button in Safari.
                <br />
                2. Scroll down and tap <span className="font-semibold text-[#F5BE3F]">Add to Home Screen</span>.
                <br />
                3. Open AYBULLO anytime—even in Airplane Mode.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-[#F5BE3F] py-2.5 text-sm font-extrabold tracking-wider text-black gold-btn-glow transition active:scale-[0.98]"
              >
                CLOSE
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
