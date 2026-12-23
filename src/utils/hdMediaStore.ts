const DB_NAME = 'sibatune_hd_media_v1';
const STORE_NAME = 'media';
const DB_VERSION = 1;

// Keep active object URLs cached per key so components reuse the decoded full-HD bitmap cleanly.
const objectUrlCache = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open media store'));
  });
}

export async function saveHdMediaBlob(key: string, blob: Blob): Promise<string> {
  const prevUrl = objectUrlCache.get(key);
  const nextUrl = URL.createObjectURL(blob);
  objectUrlCache.set(key, nextUrl);
  if (prevUrl && prevUrl !== nextUrl) {
    URL.revokeObjectURL(prevUrl);
  }

  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save HD media'));
      tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
    });
    db.close();
  } catch {
    // Keep in-memory object URL active even if storage quota is temporarily tight.
  }

  return nextUrl;
}

export async function loadHdMediaUrl(key: string): Promise<string | null> {
  const cached = objectUrlCache.get(key);
  if (cached) return cached;

  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        const val = req.result;
        resolve(val instanceof Blob ? val : null);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to load HD media'));
    });
    db.close();
    if (!blob) return null;

    const url = URL.createObjectURL(blob);
    objectUrlCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

export async function deleteHdMedia(key: string): Promise<void> {
  const prevUrl = objectUrlCache.get(key);
  if (prevUrl) {
    URL.revokeObjectURL(prevUrl);
    objectUrlCache.delete(key);
  }
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete HD media'));
    });
    db.close();
  } catch {
    // ignore cleanup failures
  }
}

/** Generate a Firestore-safe (<= 190 KB) sync copy strictly for cross-device fallback while keeping full-HD lossless copy in IndexedDB. */
export function buildFirestoreSyncDataUrl(sourceCanvas: HTMLCanvasElement): string {
  const MAX_LEN = 190_000;
  const attempts: Array<{size: number; quality: number}> = [
    {size: 800, quality: 0.92},
    {size: 720, quality: 0.9},
    {size: 640, quality: 0.88},
    {size: 540, quality: 0.85},
    {size: 460, quality: 0.82},
    {size: 380, quality: 0.78},
  ];

  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;
  const maxSrc = Math.max(srcW, srcH);

  for (const {size, quality} of attempts) {
    const scale = Math.min(1, size / maxSrc);
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    const ctx = tmp.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceCanvas, 0, 0, w, h);
    const url = tmp.toDataURL('image/jpeg', quality);
    if (url.length <= MAX_LEN) return url;
  }

  const tiny = document.createElement('canvas');
  tiny.width = 320;
  tiny.height = Math.max(1, Math.round((320 * srcH) / srcW));
  const tctx = tiny.getContext('2d');
  if (tctx) {
    tctx.drawImage(sourceCanvas, 0, 0, tiny.width, tiny.height);
    return tiny.toDataURL('image/jpeg', 0.75);
  }
  return '';
}
