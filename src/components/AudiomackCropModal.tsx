import {Check, Loader2, X} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type TouchEvent,
  type WheelEvent,
} from 'react';
import {buildFirestoreSyncDataUrl} from '../utils/hdMediaStore';

export interface CropConfirmResult {
  hdBlob: Blob;
  hdObjectUrl: string;
  syncDataUrl: string;
}

export interface AudiomackCropModalProps {
  isOpen: boolean;
  file?: File | null;
  imageSrc?: string | null;
  shape: 'circle' | 'banner';
  onCancel: () => void;
  onConfirm: (result: CropConfirmResult) => void;
}

const MAX_ZOOM = 5;
const BANNER_ASPECT = 2.2;
const LOAD_TIMEOUT_MS = 15000;

function getTouchDist(touches: React.TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

function getTouchMid(touches: React.TouchList, rect: DOMRect): {x: number; y: number} {
  return {
    x: (touches[0].clientX + touches[1].clientX) / 2 - (rect.left + rect.width / 2),
    y: (touches[0].clientY + touches[1].clientY) / 2 - (rect.top + rect.height / 2),
  };
}

function computeFrameSize(shape: 'circle' | 'banner'): {w: number; h: number} {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  if (shape === 'circle') {
    const size = Math.max(180, Math.min(vw - 32, vh - 160, 340));
    return {w: size, h: size};
  }
  const w = Math.max(240, Math.min(vw - 24, 520));
  const h = Math.round(w / BANNER_ASPECT);
  return {w, h};
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('FileReader failed'));
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        resolve(reader.result);
      } else {
        reject(new Error('Empty data URL'));
      }
    };
    reader.readAsDataURL(file);
  });
}

function probeImage(src: string): Promise<{src: string; w: number; h: number}> {
  return new Promise((resolve, reject) => {
    const probe = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Image load timeout'));
      }
    }, LOAD_TIMEOUT_MS);

    const finishOk = (w: number, h: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve({src, w, h});
    };

    const finishErr = (err: unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(err instanceof Error ? err : new Error('Image failed to load'));
    };

    probe.onload = () => {
      if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
        if (typeof probe.decode === 'function') {
          probe
            .decode()
            .then(() => finishOk(probe.naturalWidth, probe.naturalHeight))
            .catch(() => finishOk(probe.naturalWidth, probe.naturalHeight));
        } else {
          finishOk(probe.naturalWidth, probe.naturalHeight);
        }
      } else {
        finishErr(new Error('Invalid image dimensions'));
      }
    };
    probe.onerror = () => finishErr(new Error('Image decode error'));
    probe.src = src;

    if (probe.complete && probe.naturalWidth > 0 && probe.naturalHeight > 0) {
      finishOk(probe.naturalWidth, probe.naturalHeight);
    }
  });
}

function canvasToLosslessBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Export lossless PNG at full HD 1080p+ / native resolution so sharpness and colors match gallery 1:1.
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        // Fallback to max-quality JPEG (1.0) only if PNG blob creation fails
        canvas.toBlob(
          (jpgBlob) => {
            if (jpgBlob) resolve(jpgBlob);
            else reject(new Error('Could not export cropped image'));
          },
          'image/jpeg',
          1.0,
        );
      },
      'image/png',
      1.0,
    );
  });
}

export function AudiomackCropModal({
  isOpen,
  file = null,
  imageSrc = null,
  shape,
  onCancel,
  onConfirm,
}: AudiomackCropModalProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [frameSize, setFrameSize] = useState<{w: number; h: number}>(() =>
    computeFrameSize(shape),
  );
  const [loaded, setLoaded] = useState<{src: string; w: number; h: number} | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [transform, setTransform] = useState<{zoom: number; tx: number; ty: number}>({
    zoom: 1,
    tx: 0,
    ty: 0,
  });

  const transformRef = useRef(transform);
  transformRef.current = transform;
  const loadedRef = useRef(loaded);
  loadedRef.current = loaded;
  const frameSizeRef = useRef(frameSize);
  frameSizeRef.current = frameSize;

  const dragRef = useRef<{startX: number; startY: number; tx: number; ty: number} | null>(null);
  const pinchRef = useRef<{
    dist: number;
    zoom: number;
    tx: number;
    ty: number;
    midX: number;
    midY: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const updateSize = () => setFrameSize(computeFrameSize(shape));
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [isOpen, shape]);

  useEffect(() => {
    if (!isOpen) return;
    if (!file && !imageSrc) {
      setLoaded(null);
      setLoading(false);
      setLoadError('Photo failed to load, try again');
      return;
    }

    let cancelled = false;
    let objectUrlToRevoke: string | null = null;

    setLoaded(null);
    setLoading(true);
    setExporting(false);
    setLoadError(null);
    setTransform({zoom: 1, tx: 0, ty: 0});
    dragRef.current = null;
    pinchRef.current = null;

    const load = async () => {
      if (file) {
        try {
          objectUrlToRevoke = URL.createObjectURL(file);
          const result = await probeImage(objectUrlToRevoke);
          if (!cancelled) {
            setLoaded(result);
            setLoading(false);
          }
          return;
        } catch {
          if (objectUrlToRevoke) {
            URL.revokeObjectURL(objectUrlToRevoke);
            objectUrlToRevoke = null;
          }
        }

        try {
          const dataUrl = await readFileAsDataUrl(file);
          const result = await probeImage(dataUrl);
          if (!cancelled) {
            setLoaded(result);
            setLoading(false);
          }
          return;
        } catch {
          if (!cancelled) {
            setLoaded(null);
            setLoading(false);
            setLoadError('Photo failed to load, try again');
          }
          return;
        }
      }

      if (imageSrc) {
        try {
          const result = await probeImage(imageSrc);
          if (!cancelled) {
            setLoaded(result);
            setLoading(false);
          }
        } catch {
          if (!cancelled) {
            setLoaded(null);
            setLoading(false);
            setLoadError('Photo failed to load, try again');
          }
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [file, imageSrc, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  const getBaseScale = useCallback(
    (nat: {w: number; h: number}, frame: {w: number; h: number}) =>
      Math.max(frame.w / nat.w, frame.h / nat.h),
    [],
  );

  const clampTransform = useCallback(
    (zoom: number, tx: number, ty: number) => {
      const nat = loadedRef.current;
      const frame = frameSizeRef.current;
      const z = Math.min(MAX_ZOOM, Math.max(1, zoom));
      if (!nat) return {zoom: z, tx: 0, ty: 0};
      const base = getBaseScale(nat, frame);
      const dispW = nat.w * base * z;
      const dispH = nat.h * base * z;
      const maxTx = Math.max(0, (dispW - frame.w) / 2);
      const maxTy = Math.max(0, (dispH - frame.h) / 2);
      return {
        zoom: z,
        tx: Math.max(-maxTx, Math.min(maxTx, tx)),
        ty: Math.max(-maxTy, Math.min(maxTy, ty)),
      };
    },
    [getBaseScale],
  );

  useEffect(() => {
    if (!loaded) return;
    setTransform((prev) => clampTransform(prev.zoom, prev.tx, prev.ty));
  }, [clampTransform, frameSize, loaded]);

  if (!isOpen) return null;

  const baseScale = loaded ? getBaseScale(loaded, frameSize) : 1;
  const dispW = loaded ? loaded.w * baseScale : 0;
  const dispH = loaded ? loaded.h * baseScale : 0;

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!loaded || exporting) return;
    if (e.touches.length === 2 && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const mid = getTouchMid(e.touches, rect);
      pinchRef.current = {
        dist: getTouchDist(e.touches),
        zoom: transformRef.current.zoom,
        tx: transformRef.current.tx,
        ty: transformRef.current.ty,
        midX: mid.x,
        midY: mid.y,
      };
      dragRef.current = null;
      return;
    }
    if (e.touches.length === 1) {
      dragRef.current = {
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        tx: transformRef.current.tx,
        ty: transformRef.current.ty,
      };
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (!loaded || exporting) return;
    if (e.touches.length === 2 && pinchRef.current && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const dist = getTouchDist(e.touches);
      if (pinchRef.current.dist <= 0) return;
      const mid = getTouchMid(e.touches, rect);
      const nextZoom = Math.min(
        MAX_ZOOM,
        Math.max(1, pinchRef.current.zoom * (dist / pinchRef.current.dist)),
      );
      const ratio = nextZoom / pinchRef.current.zoom;
      const nextTx = mid.x - (pinchRef.current.midX - pinchRef.current.tx) * ratio;
      const nextTy = mid.y - (pinchRef.current.midY - pinchRef.current.ty) * ratio;
      setTransform(clampTransform(nextZoom, nextTx, nextTy));
      return;
    }
    if (e.touches.length === 1 && dragRef.current) {
      const dx = e.touches[0].clientX - dragRef.current.startX;
      const dy = e.touches[0].clientY - dragRef.current.startY;
      setTransform(
        clampTransform(
          transformRef.current.zoom,
          dragRef.current.tx + dx,
          dragRef.current.ty + dy,
        ),
      );
    }
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && loaded) {
      pinchRef.current = null;
      dragRef.current = {
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        tx: transformRef.current.tx,
        ty: transformRef.current.ty,
      };
      return;
    }
    pinchRef.current = null;
    dragRef.current = null;
  };

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (!loaded || exporting) return;
    e.preventDefault();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      tx: transformRef.current.tx,
      ty: transformRef.current.ty,
    };
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setTransform(
      clampTransform(
        transformRef.current.zoom,
        dragRef.current.tx + dx,
        dragRef.current.ty + dy,
      ),
    );
  };

  const handleMouseUp = () => {
    dragRef.current = null;
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!loaded || exporting) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    const cur = transformRef.current;
    const nextZoom = Math.min(MAX_ZOOM, Math.max(1, cur.zoom * factor));
    const ratio = nextZoom / cur.zoom;
    setTransform(clampTransform(nextZoom, cur.tx * ratio, cur.ty * ratio));
  };

  const handleConfirm = async () => {
    const img = imgRef.current;
    const nat = loadedRef.current;
    const frame = frameSizeRef.current;
    const cur = transformRef.current;
    if (!img || !nat || img.naturalWidth === 0 || exporting) {
      if (!img || !nat) setLoadError('Photo failed to load, try again');
      return;
    }

    setExporting(true);
    try {
      const base = getBaseScale(nat, frame);
      const totalScale = base * cur.zoom;
      const renderedW = nat.w * totalScale;
      const renderedH = nat.h * totalScale;

      const cropLeftScreen = renderedW / 2 - frame.w / 2 - cur.tx;
      const cropTopScreen = renderedH / 2 - frame.h / 2 - cur.ty;

      let sx = cropLeftScreen / totalScale;
      let sy = cropTopScreen / totalScale;
      let sw = frame.w / totalScale;
      let sh = frame.h / totalScale;

      sx = Math.max(0, Math.min(nat.w - 1, sx));
      sy = Math.max(0, Math.min(nat.h - 1, sy));
      sw = Math.max(1, Math.min(nat.w - sx, sw));
      sh = Math.max(1, Math.min(nat.h - sy, sh));

      // Keep FULL ORIGINAL resolution (never downscale below 1080p; allow up to 2400px-2640px for ultra-sharp zoom).
      const outW =
        shape === 'circle'
          ? Math.min(2400, Math.max(1080, Math.round(sw)))
          : Math.min(2640, Math.max(1980, Math.round(sw)));
      const outH = shape === 'circle' ? outW : Math.round(outW / BANNER_ASPECT);

      const isUncroppedExact =
        file &&
        cur.zoom <= 1.005 &&
        Math.abs(sx) < 2 &&
        Math.abs(sy) < 2 &&
        Math.abs(sw - nat.w) < 4 &&
        Math.abs(sh - nat.h) < 4;

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setLoadError('Photo failed to load, try again');
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

      // If the user left the full image untouched, store the exact original File blob with zero re-encoding.
      const hdBlob = isUncroppedExact ? file : await canvasToLosslessBlob(canvas);
      const hdObjectUrl = URL.createObjectURL(hdBlob);
      const syncDataUrl = buildFirestoreSyncDataUrl(canvas);

      onConfirm({hdBlob, hdObjectUrl, syncDataUrl});
    } catch {
      setLoadError('Photo failed to load, try again');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={shape === 'circle' ? 'Crop profile photo' : 'Crop banner photo'}
      className="fixed inset-0 z-[150] flex flex-col overflow-hidden bg-black text-white select-none touch-none"
    >
      {/* Full-Screen Interactive Image Stage with Cutout Frame */}
      <div
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className="relative flex flex-1 cursor-grab items-center justify-center overflow-hidden bg-black active:cursor-grabbing"
      >
        {loaded && (
          <img
            ref={imgRef}
            src={loaded.src}
            alt="Crop preview"
            draggable={false}
            onError={() => {
              setLoaded(null);
              setLoading(false);
              setLoadError('Photo failed to load, try again');
            }}
            style={{
              width: `${dispW}px`,
              height: `${dispH}px`,
              maxWidth: 'none',
              maxHeight: 'none',
              transform: `translate3d(${transform.tx}px, ${transform.ty}px, 0) scale(${transform.zoom})`,
              transformOrigin: 'center center',
              willChange: 'transform',
            }}
            className="pointer-events-none relative z-0 shrink-0 select-none"
          />
        )}

        {/* Exact Audiomack Dark Cutout Crop Frame (bright inside, dimmed photo outside) */}
        <div
          aria-hidden="true"
          style={{
            width: `${frameSize.w}px`,
            height: `${frameSize.h}px`,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.62)',
          }}
          className={`pointer-events-none absolute z-10 border border-white/85 ${
            shape === 'circle' ? 'rounded-full' : 'rounded-none'
          }`}
        />

        {(loading || exporting) && (
          <div className="pointer-events-none absolute z-20 flex flex-col items-center gap-2 text-white">
            <Loader2 className="h-8 w-8 animate-spin text-[#FFC107]" />
          </div>
        )}

        {!loading && loadError && (
          <div className="absolute z-20 mx-6 flex max-w-xs flex-col items-center gap-3 rounded-2xl bg-[#1A1A1A] px-5 py-4 text-center">
            <p className="text-[14px] font-semibold text-white">{loadError}</p>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full bg-white px-5 py-2 text-[13px] font-bold text-black transition active:scale-95"
            >
              Close
            </button>
          </div>
        )}
      </div>

      {/* Minimal Top Bar: ONLY Cancel (X) and Done (Checkmark) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-3 pt-3 pb-2">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel crop"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center text-white transition active:scale-90"
        >
          <X className="h-7 w-7" strokeWidth={2.2} />
        </button>

        <button
          type="button"
          onClick={() => void handleConfirm()}
          disabled={!loaded || loading || exporting || Boolean(loadError)}
          aria-label="Done cropping"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center text-[#FFC107] transition active:scale-90 disabled:opacity-35"
        >
          <Check className="h-7 w-7" strokeWidth={2.6} />
        </button>
      </div>
    </div>
  );
}
