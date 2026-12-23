import {User} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type TouchEvent,
  type WheelEvent,
} from 'react';

interface ProfilePictureModalProps {
  isOpen: boolean;
  imageUrl?: string | null;
  displayName: string;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

export function ProfilePictureModal({
  isOpen,
  imageUrl,
  displayName,
  onClose,
}: ProfilePictureModalProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({x: 0, y: 0});
  const [isInteracting, setIsInteracting] = useState(false);

  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const panRef = useRef({x: 0, y: 0});
  panRef.current = pan;

  const dragStartRef = useRef<{x: number; y: number; panX: number; panY: number} | null>(null);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const swipeDownStartYRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);
  const lastTouchTimeRef = useRef<number>(0);
  const singleTapTimerRef = useRef<number | null>(null);
  const didMoveRef = useRef<boolean>(false);
  const pushedHistoryRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setZoom(1);
    setPan({x: 0, y: 0});
    didMoveRef.current = false;
    lastTapRef.current = 0;

    if (typeof window !== 'undefined') {
      window.history.pushState({sibatunePhotoViewer: true}, '');
      pushedHistoryRef.current = true;
    }

    const handlePopState = () => {
      pushedHistoryRef.current = false;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (pushedHistoryRef.current && window.history.state?.sibatunePhotoViewer) {
        pushedHistoryRef.current = false;
        window.history.back();
      }
    };
  }, [isOpen, imageUrl, onClose]);

  if (!isOpen) return null;

  const toggleDoubleTapZoom = () => {
    if (zoomRef.current > 1.05) {
      setZoom(1);
      setPan({x: 0, y: 0});
    } else {
      setZoom(2.5);
      setPan({x: 0, y: 0});
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom((z) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((z * factor).toFixed(3))));
      if (next <= 1.01) setPan({x: 0, y: 0});
      return next;
    });
  };

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (Date.now() - lastTouchTimeRef.current < 600) return;
    didMoveRef.current = false;
    if (zoomRef.current <= 1.01) return;
    e.preventDefault();
    setIsInteracting(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: panRef.current.x,
      panY: panRef.current.y,
    };
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.hypot(dx, dy) > 4) didMoveRef.current = true;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handleMouseUp = () => {
    setIsInteracting(false);
    dragStartRef.current = null;
  };

  const getTouchDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      didMoveRef.current = true;
      setIsInteracting(true);
      pinchStartDistRef.current = getTouchDistance(e.touches);
      pinchStartZoomRef.current = zoomRef.current;
      dragStartRef.current = null;
      swipeDownStartYRef.current = null;
      return;
    }
    if (e.touches.length === 1) {
      didMoveRef.current = false;
      const t = e.touches[0];
      if (zoomRef.current > 1.01) {
        setIsInteracting(true);
        dragStartRef.current = {
          x: t.clientX,
          y: t.clientY,
          panX: panRef.current.x,
          panY: panRef.current.y,
        };
        swipeDownStartYRef.current = null;
      } else {
        swipeDownStartYRef.current = t.clientY;
      }
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      didMoveRef.current = true;
      const dist = getTouchDistance(e.touches);
      const ratio = dist / pinchStartDistRef.current;
      const next = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, Number((pinchStartZoomRef.current * ratio).toFixed(3))),
      );
      setZoom(next);
      if (next <= 1.01) setPan({x: 0, y: 0});
      return;
    }
    if (e.touches.length === 1 && dragStartRef.current) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > 6) didMoveRef.current = true;
      setPan({
        x: dragStartRef.current.panX + dx,
        y: dragStartRef.current.panY + dy,
      });
      return;
    }
    if (e.touches.length === 1 && swipeDownStartYRef.current !== null && zoomRef.current <= 1.01) {
      const dy = e.touches[0].clientY - swipeDownStartYRef.current;
      if (Math.abs(dy) > 10) didMoveRef.current = true;
      if (dy > 80) {
        swipeDownStartYRef.current = null;
        onClose();
      }
    }
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    lastTouchTimeRef.current = Date.now();
    if (e.touches.length === 1 && zoomRef.current > 1.01) {
      pinchStartDistRef.current = null;
      dragStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        panX: panRef.current.x,
        panY: panRef.current.y,
      };
      return;
    }
    setIsInteracting(false);
    pinchStartDistRef.current = null;
    dragStartRef.current = null;
    swipeDownStartYRef.current = null;

    if (!didMoveRef.current && e.touches.length === 0) {
      const now = Date.now();
      if (now - lastTapRef.current < 260) {
        if (singleTapTimerRef.current !== null) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapRef.current = 0;
        toggleDoubleTapZoom();
      } else {
        lastTapRef.current = now;
        if (zoomRef.current <= 1.01) {
          singleTapTimerRef.current = window.setTimeout(() => {
            singleTapTimerRef.current = null;
            onClose();
          }, 260);
        }
      }
    }
  };

  const handleDesktopClick = () => {
    if (Date.now() - lastTouchTimeRef.current < 600) return;
    if (didMoveRef.current) return;
    if (zoomRef.current <= 1.01) {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      singleTapTimerRef.current = window.setTimeout(() => {
        singleTapTimerRef.current = null;
        onClose();
      }, 240);
    }
  };

  const handleDesktopDoubleClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (singleTapTimerRef.current !== null) {
      window.clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = null;
    }
    toggleDoubleTapZoom();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${displayName} profile picture`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={handleDesktopClick}
      onDoubleClick={handleDesktopDoubleClick}
      className={`fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-black select-none touch-none ${
        zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      }`}
    >
      <div
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transition: isInteracting ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="flex h-full w-full items-center justify-center"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={displayName}
            draggable={false}
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <div className="flex h-56 w-56 items-center justify-center rounded-full bg-[#121212]">
            <User className="h-24 w-24 text-[#8E8E93]" />
          </div>
        )}
      </div>
    </div>
  );
}
