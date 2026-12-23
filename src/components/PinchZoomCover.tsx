import {
  useEffect,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {isDefaultFeatherCover, upgradeToHdCover} from './CoverArtwork';
import {FlatFeatherMark} from './PremiumALogo';

interface PinchZoomCoverProps {
  coverDataUrl?: string;
  alt: string;
  maxScale?: number;
  fillMode?: 'square' | 'fullscreen';
  className?: string;
  onSingleTap?: () => void;
  onDoubleTapLike?: () => void;
  onSwipeDown?: () => void;
  onScaleChange?: (scale: number) => void;
}

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

export function PinchZoomCover({
  coverDataUrl,
  alt,
  maxScale = 3,
  fillMode = 'square',
  className = '',
  onSingleTap,
  onDoubleTapLike,
  onSwipeDown,
  onScaleChange,
}: PinchZoomCoverProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [swipeY, setSwipeY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [imgError, setImgError] = useState(false);

  const scaleRef = useRef(1);
  const txRef = useRef(0);
  const tyRef = useRef(0);

  const pinchRef = useRef<{startDist: number; startScale: number} | null>(null);
  const panRef = useRef<{startX: number; startY: number; startTx: number; startTy: number} | null>(
    null,
  );
  const swipeDownRef = useRef<{startY: number; startX: number; moved: boolean} | null>(null);
  const lastTapRef = useRef<number>(0);
  const singleTapTimerRef = useRef<number | null>(null);
  const gestureMovedRef = useRef(false);

  useEffect(() => {
    setImgError(false);
  }, [coverDataUrl]);

  const isDefaultFeather = isDefaultFeatherCover(coverDataUrl) || imgError;
  const useHighRes = fillMode === 'fullscreen' || scale > 1.04;
  const resolvedSrc = isDefaultFeather ? '' : upgradeToHdCover(coverDataUrl, useHighRes);

  useEffect(() => {
    scaleRef.current = scale;
    onScaleChange?.(scale);
  }, [onScaleChange, scale]);

  useEffect(() => {
    txRef.current = tx;
    tyRef.current = ty;
  }, [tx, ty]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  const clampPan = (nextTx: number, nextTy: number, targetScale: number) => {
    const el = containerRef.current;
    if (!el || targetScale <= 1) return {x: 0, y: 0};
    const maxX = ((targetScale - 1) * el.clientWidth) / 2;
    const maxY = ((targetScale - 1) * el.clientHeight) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nextTx)),
      y: Math.max(-maxY, Math.min(maxY, nextTy)),
    };
  };

  const resetZoom = () => {
    setDragging(false);
    setScale(1);
    setTx(0);
    setTy(0);
    setSwipeY(0);
  };

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    gestureMovedRef.current = false;

    if (e.touches.length === 2) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      panRef.current = null;
      swipeDownRef.current = null;
      setSwipeY(0);
      setDragging(true);
      pinchRef.current = {
        startDist: Math.max(1, getTouchDistance(e.touches[0], e.touches[1])),
        startScale: scaleRef.current,
      };
      return;
    }

    if (e.touches.length === 1) {
      const t = e.touches[0];
      if (scaleRef.current > 1.02) {
        setDragging(true);
        panRef.current = {
          startX: t.clientX,
          startY: t.clientY,
          startTx: txRef.current,
          startTy: tyRef.current,
        };
        swipeDownRef.current = null;
      } else {
        panRef.current = null;
        swipeDownRef.current = {startY: t.clientY, startX: t.clientX, moved: false};
      }
    }
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current) {
      gestureMovedRef.current = true;
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const nextScale = Math.max(
        1,
        Math.min(maxScale, pinchRef.current.startScale * (dist / pinchRef.current.startDist)),
      );
      setScale(nextScale);
      const clamped = clampPan(txRef.current, tyRef.current, nextScale);
      setTx(clamped.x);
      setTy(clamped.y);
      return;
    }

    if (e.touches.length === 1 && panRef.current && scaleRef.current > 1.02) {
      const t = e.touches[0];
      const dx = t.clientX - panRef.current.startX;
      const dy = t.clientY - panRef.current.startY;
      if (Math.hypot(dx, dy) > 4) gestureMovedRef.current = true;
      const clamped = clampPan(
        panRef.current.startTx + dx,
        panRef.current.startTy + dy,
        scaleRef.current,
      );
      setTx(clamped.x);
      setTy(clamped.y);
      return;
    }

    if (e.touches.length === 1 && swipeDownRef.current && onSwipeDown && scaleRef.current <= 1.02) {
      const t = e.touches[0];
      const dy = t.clientY - swipeDownRef.current.startY;
      const dx = Math.abs(t.clientX - swipeDownRef.current.startX);
      if (dy > 8 && dy > dx) {
        gestureMovedRef.current = true;
        swipeDownRef.current.moved = true;
        setDragging(true);
        setSwipeY(Math.min(220, dy * 0.85));
      } else if (Math.hypot(dx, dy) > 8) {
        gestureMovedRef.current = true;
      }
    }
  };

  const handleTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (pinchRef.current && e.touches.length < 2) {
      pinchRef.current = null;
      setDragging(false);
      if (scaleRef.current < 1.06) {
        resetZoom();
      }
      return;
    }

    if (panRef.current) {
      panRef.current = null;
      setDragging(false);
      if (gestureMovedRef.current) return;
    }

    if (swipeDownRef.current) {
      const didSwipeClose = swipeDownRef.current.moved && swipeY > 82 && onSwipeDown;
      swipeDownRef.current = null;
      setDragging(false);
      if (didSwipeClose) {
        setSwipeY(0);
        onSwipeDown();
        return;
      }
      setSwipeY(0);
    }

    if (!gestureMovedRef.current) {
      const now = Date.now();
      const delta = now - lastTapRef.current;
      lastTapRef.current = now;

      if (delta > 0 && delta < 260) {
        if (singleTapTimerRef.current) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        if (scaleRef.current > 1.02) {
          resetZoom();
        } else {
          onDoubleTapLike?.();
        }
        return;
      }

      if (onSingleTap && scaleRef.current <= 1.02) {
        if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = window.setTimeout(() => {
          singleTapTimerRef.current = null;
          onSingleTap();
        }, 235);
      }
    }
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && scaleRef.current <= 1.02) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.max(1, Math.min(maxScale, scaleRef.current * factor));
    setDragging(false);
    setScale(nextScale);
    const clamped = clampPan(txRef.current, tyRef.current, nextScale);
    setTx(clamped.x);
    setTy(clamped.y);
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.nativeEvent as PointerEvent).pointerType === 'touch') return;
    if (e.detail >= 2) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (scaleRef.current > 1.02) {
        resetZoom();
      } else {
        onDoubleTapLike?.();
      }
      return;
    }
    if (onSingleTap && scaleRef.current <= 1.02) {
      if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = window.setTimeout(() => {
        singleTapTimerRef.current = null;
        onSingleTap();
      }, 220);
    }
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onWheel={handleWheel}
      onClick={handleClick}
      style={{
        touchAction: scale > 1.02 || Boolean(onSwipeDown) ? 'none' : 'manipulation',
      }}
      className={`relative select-none overflow-hidden bg-black ${
        scale > 1.02 ? 'cursor-grab active:cursor-grabbing' : onSingleTap ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div
        style={{
          transform: `translate3d(${tx}px, ${ty + swipeY}px, 0) scale(${scale})`,
          transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
        className="relative flex h-full w-full items-center justify-center"
      >
        {isDefaultFeather ? (
          <FlatFeatherMark
            title={alt}
            className={
              fillMode === 'fullscreen'
                ? 'h-[70vw] max-h-[420px] w-[70vw] max-w-[420px] shrink-0'
                : 'h-[70%] w-[70%] shrink-0'
            }
          />
        ) : (
          <img
            src={resolvedSrc}
            alt={alt}
            draggable={false}
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setImgError(true)}
            className="block h-full w-full object-cover"
          />
        )}
      </div>
    </div>
  );
}
