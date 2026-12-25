import {useEffect, useRef} from 'react';

/**
 * Best-effort, non-blocking screenshot detection for browsers that expose
 * screenshot keys (PrintScreen, Cmd+Shift+3/4/5/S) or a custom WebView event
 * ('sibatune:screenshot'). Never calls preventDefault() and never blocks screenshots.
 */
export function useScreenshotDetect(enabled: boolean, onDetected: () => void) {
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const trigger = () => {
      const now = Date.now();
      if (now - lastTriggerRef.current < 2500) return;
      lastTriggerRef.current = now;
      onDetectedRef.current();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        trigger();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.metaKey && e.shiftKey && (key === '3' || key === '4' || key === '5' || key === 's')) {
        trigger();
      }
    };

    const handleCustomEvent = () => {
      trigger();
    };

    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('sibatune:screenshot', handleCustomEvent);

    return () => {
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('sibatune:screenshot', handleCustomEvent);
    };
  }, [enabled]);
}
