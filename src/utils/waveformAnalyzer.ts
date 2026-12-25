import type {Song} from '../types/music';
import {getOfflineAudio} from './offlineStorage';

export const WAVEFORM_BAR_COUNT = 96;

const STORAGE_KEY = 'sibatune_waveform_cache_v1';
const MAX_CACHED_SONGS = 60;

const memoryCache = new Map<string, number[]>();
const inflightMap = new Map<string, Promise<number[] | null>>();
let storageLoaded = false;

function loadStorageCache(): void {
  if (storageLoaded || typeof window === 'undefined') return;
  storageLoaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, number[]>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [k, v] of Object.entries(parsed)) {
      if (Array.isArray(v) && v.length > 0) {
        memoryCache.set(k, v);
      }
    }
  } catch {
    // ignore corrupt cache
  }
}

function saveStorageCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const entries = Array.from(memoryCache.entries()).slice(-MAX_CACHED_SONGS);
    const obj: Record<string, number[]> = {};
    for (const [k, v] of entries) {
      obj[k] = v;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // ignore quota errors
  }
}

export function buildWaveformCacheKey(song: Song): string {
  const linkKey = (song.link || '').trim().slice(0, 180);
  return `${song.id}::${linkKey}`;
}

export function getCachedWaveform(song: Song | null): number[] | null {
  if (!song) return null;
  loadStorageCache();
  const key = buildWaveformCacheKey(song);
  const exact = memoryCache.get(key);
  if (exact && exact.length === WAVEFORM_BAR_COUNT) return exact;
  return null;
}

function computePeaksFromBuffer(audioBuffer: AudioBuffer, barCount: number): number[] {
  const channelCount = Math.min(2, audioBuffer.numberOfChannels);
  const channels: Float32Array[] = [];
  for (let c = 0; c < channelCount; c += 1) {
    channels.push(audioBuffer.getChannelData(c));
  }

  const totalSamples = audioBuffer.length;
  if (totalSamples === 0 || channels.length === 0) {
    return Array.from({length: barCount}, () => 10);
  }

  const blockSize = Math.max(1, Math.floor(totalSamples / barCount));
  const rawLevels: number[] = new Array(barCount);

  for (let i = 0; i < barCount; i += 1) {
    const start = i * blockSize;
    const end = i === barCount - 1 ? totalSamples : Math.min(totalSamples, start + blockSize);
    const len = Math.max(1, end - start);

    // Sample densely inside each bin without stalling main thread on huge lossless files
    const stride = Math.max(1, Math.floor(len / 1200));
    let sumSq = 0;
    let peak = 0;
    let count = 0;

    for (let s = start; s < end; s += stride) {
      let amp = 0;
      for (let c = 0; c < channels.length; c += 1) {
        amp += Math.abs(channels[c][s]);
      }
      amp /= channels.length;
      sumSq += amp * amp;
      if (amp > peak) peak = amp;
      count += 1;
    }

    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    // Blend RMS energy with true peak so quiet verses stay low and loud choruses hit high
    rawLevels[i] = rms * 0.65 + peak * 0.35;
  }

  // Use 98th percentile as reference ceiling so a single transient click doesn't flatten the song
  const sorted = [...rawLevels].sort((a, b) => a - b);
  const p98 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.98))] || 0.0001;
  const ceiling = Math.max(p98, 0.0001);

  return rawLevels.map((level) => {
    const ratio = Math.min(1, Math.max(0, level / ceiling));
    // Gentle dynamic curve preserves quiet intros/verses while making choruses tall
    const shaped = Math.pow(ratio, 1.2);
    return Math.round(6 + shaped * 94);
  });
}

async function fetchAudioArrayBuffer(song: Song): Promise<ArrayBuffer | null> {
  // 1. Offline IndexedDB copy (instant, zero network cost)
  try {
    const offline = await getOfflineAudio(song.id);
    if (offline?.blob && offline.blob.size > 0) {
      return await offline.blob.arrayBuffer();
    }
  } catch {
    // fall through to network fetch
  }

  const rawLink = (song.link || '').trim();
  if (!rawLink) return null;

  // 2. Direct fetch (same-origin /api/uploads, blob:, data:, or CORS-enabled URLs)
  try {
    const resp = await fetch(rawLink, {method: 'GET'});
    if (resp.ok) {
      const buf = await resp.arrayBuffer();
      if (buf.byteLength > 0) return buf;
    }
  } catch {
    // fall through to same-origin audio proxy for external HTTP(S) tracks
  }

  // 3. Same-origin audio proxy fallback for external HTTP(S) URLs without CORS headers
  if (/^https?:\/\//i.test(rawLink)) {
    try {
      const proxyUrl = `/api/proxy-audio?url=${encodeURIComponent(rawLink)}`;
      const resp = await fetch(proxyUrl, {method: 'GET'});
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        if (buf.byteLength > 0) return buf;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function analyzeSongWaveform(
  song: Song,
  barCount = WAVEFORM_BAR_COUNT,
): Promise<number[] | null> {
  loadStorageCache();
  const key = buildWaveformCacheKey(song);
  const cached = memoryCache.get(key);
  if (cached && cached.length === barCount) {
    return cached;
  }

  const existing = inflightMap.get(key);
  if (existing) {
    return existing;
  }

  const task = (async (): Promise<number[] | null> => {
    const arrayBuffer = await fetchAudioArrayBuffer(song);
    if (!arrayBuffer) return null;

    const AudioCtx =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext
        : undefined;
    if (!AudioCtx) return null;

    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioCtx();
      // Pass a detached copy so decodeAudioData never throws on transferred buffers
      const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
      const peaks = computePeaksFromBuffer(decoded, barCount);
      memoryCache.set(key, peaks);
      saveStorageCache();
      return peaks;
    } catch {
      return null;
    } finally {
      if (ctx) {
        void ctx.close().catch(() => undefined);
      }
      inflightMap.delete(key);
    }
  })();

  inflightMap.set(key, task);
  return task;
}
