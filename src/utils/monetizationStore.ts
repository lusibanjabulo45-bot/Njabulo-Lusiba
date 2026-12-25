export type AccountTier = 'free' | 'premium';

export type PremiumPlan = 'monthly' | 'yearly';

export const PREMIUM_PRICES: Record<PremiumPlan, {amountZar: number; label: string; days: number; cadence: string}> = {
  monthly: {amountZar: 29.99, label: 'R29.99', days: 30, cadence: 'month'},
  yearly: {amountZar: 299.99, label: 'R299.99', days: 365, cadence: 'year'},
};

export interface PremiumRecord {
  active: boolean;
  untilMs: number;
  plan: PremiumPlan;
}

export interface BoostRecord {
  songId: string;
  plan: '7d' | '30d';
  priceZar: number;
  boostedUntilMs: number;
  createdAtMs: number;
}

export interface ComingSoonItem {
  id: string;
  title: string;
  artist: string;
  coverDataUrl?: string;
  genre: string;
  releaseAtMs: number;
  releaseLabel: string;
  trackCount: number;
  tracks?: Array<{number: number; title: string}>;
  baseWaiting: number;
  kind: 'album' | 'ep' | 'song' | 'audiobook';
  category?: string;
  narrator?: string;
  previewAudioUrl?: string;
  chapterCount?: number;
}

const WELCOME_DONE_KEY = 'sibatune_welcome_done_v1';
const PREMIUM_MAP_KEY = 'sibatune_premium_accounts_v1';
const ARTIST_MODE_MAP_KEY = 'sibatune_artist_mode_v1';
const BOOSTS_KEY = 'sibatune_boosted_songs_v1';
const NOTIFY_MAP_KEY = 'sibatune_notify_waitlist_v1';

const DAY_MS = 24 * 60 * 60 * 1000;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function clearWelcomeCompleted(): void {
  try {
    localStorage.removeItem(WELCOME_DONE_KEY);
  } catch {
    // ignore
  }
}

export function loadPremiumMap(): Record<string, PremiumRecord> {
  return safeReadJson<Record<string, PremiumRecord>>(PREMIUM_MAP_KEY, {});
}

export function savePremiumForAccount(
  accountKey: string,
  planOrDays: PremiumPlan | number = 'monthly',
): PremiumRecord {
  const map = loadPremiumMap();
  const existing = map[accountKey];
  const baseMs = existing && existing.untilMs > Date.now() ? existing.untilMs : Date.now();
  const plan: PremiumPlan =
    planOrDays === 'yearly' || (typeof planOrDays === 'number' && planOrDays >= 300)
      ? 'yearly'
      : 'monthly';
  const durationDays =
    typeof planOrDays === 'number' ? planOrDays : PREMIUM_PRICES[plan].days;
  const record: PremiumRecord = {
    active: true,
    untilMs: baseMs + durationDays * DAY_MS,
    plan,
  };
  map[accountKey] = record;
  safeWriteJson(PREMIUM_MAP_KEY, map);
  return record;
}

export function getActivePremium(accountKey: string | null | undefined, nowMs = Date.now()): PremiumRecord | null {
  if (!accountKey) return null;
  const rec = loadPremiumMap()[accountKey];
  if (!rec || !rec.active || rec.untilMs <= nowMs) return null;
  return rec;
}

export function clearPremiumForAccount(accountKey: string | null | undefined): void {
  if (!accountKey) return;
  const map = loadPremiumMap();
  if (map[accountKey]) {
    delete map[accountKey];
    safeWriteJson(PREMIUM_MAP_KEY, map);
  }
}

export function loadArtistModeMap(): Record<string, boolean> {
  return safeReadJson<Record<string, boolean>>(ARTIST_MODE_MAP_KEY, {});
}

export function saveArtistModeForAccount(accountKey: string, enabled: boolean): void {
  const map = loadArtistModeMap();
  map[accountKey] = enabled;
  safeWriteJson(ARTIST_MODE_MAP_KEY, map);
}

export function loadBoostsMap(): Record<string, BoostRecord> {
  const raw = safeReadJson<Record<string, BoostRecord>>(BOOSTS_KEY, {});
  const now = Date.now();
  const active: Record<string, BoostRecord> = {};
  for (const [id, rec] of Object.entries(raw)) {
    if (rec && rec.boostedUntilMs > now) {
      active[id] = rec;
    }
  }
  return active;
}

export function saveBoostSong(songId: string, plan: '7d' | '30d'): BoostRecord {
  const map = loadBoostsMap();
  const days = plan === '7d' ? 7 : 30;
  const priceZar = plan === '7d' ? 50 : 120;
  const rec: BoostRecord = {
    songId,
    plan,
    priceZar,
    boostedUntilMs: Date.now() + days * DAY_MS,
    createdAtMs: Date.now(),
  };
  map[songId] = rec;
  safeWriteJson(BOOSTS_KEY, map);
  return rec;
}

export function loadNotifySet(): Set<string> {
  const arr = safeReadJson<string[]>(NOTIFY_MAP_KEY, []);
  return new Set(Array.isArray(arr) ? arr : []);
}

export function toggleNotifyId(id: string): Set<string> {
  const next = loadNotifySet();
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  safeWriteJson(NOTIFY_MAP_KEY, Array.from(next));
  return next;
}

export function formatRelativeTime(timestampMs: number | undefined, nowMs = Date.now()): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return 'Recently';
  // Convert accidental unix seconds to milliseconds
  let ms = timestampMs;
  if (ms > 1_000_000_000 && ms < 10_000_000_000) {
    ms = ms * 1000;
  }
  // Ignore invalid/epoch placeholder timestamps (prevents "693mo ago")
  if (ms < 1_000_000_000_000) return 'Recently';
  const diffSec = Math.max(0, Math.floor((nowMs - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months > 24) return 'Recently';
  return `${months}mo ago`;
}

const NON_GENRE_LABELS = new Set(['album', 'ep', 'single', 'track', 'mixtape', 'lp', '']);

export function resolveDisplayGenre(genre?: string | null): string {
  const cleaned = (genre || '').trim();
  if (!cleaned || NON_GENRE_LABELS.has(cleaned.toLowerCase())) return '';
  return cleaned;
}

export function formatReleaseDateShort(ms: number): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return 'Soon';
  return `Releases ${d.toLocaleDateString('en-ZA', {day: 'numeric', month: 'short'})}`;
}

export function formatCountdownCompact(targetMs: number, nowMs = Date.now()): string {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (d > 0) return `${d}d : ${pad(h)}h : ${pad(m)}m`;
  const s = totalSec % 60;
  return `${pad(h)}h : ${pad(m)}m : ${pad(s)}s`;
}

export function formatDateReadable(ms: number): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-ZA', {day: 'numeric', month: 'short', year: 'numeric'});
}
