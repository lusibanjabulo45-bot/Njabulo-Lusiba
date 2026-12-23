import type {Song} from '../types/music';

export function isSongScheduledLocked(song: Pick<Song, 'releaseAtMs'>, nowMs = Date.now()): boolean {
  return typeof song.releaseAtMs === 'number' && Number.isFinite(song.releaseAtMs) && song.releaseAtMs > nowMs;
}

export function formatReleaseCountdown(releaseAtMs: number, nowMs = Date.now()): string {
  const diff = Math.max(0, releaseAtMs - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');

  if (days > 0) {
    return `${days}d ${hh}h ${mm}m ${ss}s`;
  }
  return `${hh}h ${mm}m ${ss}s`;
}

const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function parseDateParts(raw?: string, fallbackMs?: number): {day: number; monthIdx: number; year: number; timeSuffix?: string} | null {
  if (raw && raw.trim()) {
    const trimmed = raw.trim();
    // Match YYYY-MM-DD (optionally followed by space or T and HH:MM)
    const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}:\d{2}))?/);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      if (year >= 1900 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return {
          day,
          monthIdx: month - 1,
          year,
          timeSuffix: isoMatch[4],
        };
      }
    }

    // Match DD MonthName YYYY (already in words)
    const wordMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (wordMatch) {
      const day = Number(wordMatch[1]);
      const monthNameLower = wordMatch[2].toLowerCase();
      const monthIdx = FULL_MONTH_NAMES.findIndex((m) => m.toLowerCase().startsWith(monthNameLower.slice(0, 3)));
      const year = Number(wordMatch[3]);
      if (monthIdx >= 0 && year >= 1900 && day >= 1 && day <= 31) {
        return {day, monthIdx, year};
      }
    }

    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        day: parsed.getDate(),
        monthIdx: parsed.getMonth(),
        year: parsed.getFullYear(),
      };
    }
  }

  if (typeof fallbackMs === 'number' && Number.isFinite(fallbackMs) && fallbackMs > 0) {
    const d = new Date(fallbackMs);
    if (!Number.isNaN(d.getTime())) {
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return {
        day: d.getDate(),
        monthIdx: d.getMonth(),
        year: d.getFullYear(),
        timeSuffix: `${hh}:${mi}`,
      };
    }
  }

  return null;
}

export function formatReleaseDateWords(
  song: Partial<Pick<Song, 'releaseDate' | 'releaseAtMs' | 'addedAt'>>,
): string {
  const parts = parseDateParts(song.releaseDate, song.releaseAtMs ?? song.addedAt);
  if (parts) {
    return `${parts.day} ${FULL_MONTH_NAMES[parts.monthIdx]} ${parts.year}`;
  }
  const now = new Date();
  return `${now.getDate()} ${FULL_MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
}

export function extractReleaseYear(
  song: Partial<Pick<Song, 'releaseDate' | 'releaseAtMs' | 'addedAt'>>,
): number {
  const parts = parseDateParts(song.releaseDate, song.releaseAtMs ?? song.addedAt);
  if (parts) return parts.year;
  return new Date().getFullYear();
}

export function formatReleaseDisplay(
  song: Partial<Pick<Song, 'releaseDate' | 'releaseAtMs'>>,
): string {
  const parts = parseDateParts(song.releaseDate, song.releaseAtMs);
  if (parts) {
    const base = `${parts.day} ${FULL_MONTH_NAMES[parts.monthIdx]} ${parts.year}`;
    return parts.timeSuffix ? `${base}, ${parts.timeSuffix}` : base;
  }
  return '1 January 2026';
}

export function buildSongSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return base || 'track';
}

export function buildReleasedShareUrl(song: Pick<Song, 'title'>): string {
  return `https://sibatune.app/song/${buildSongSlug(song.title)}`;
}

export function buildReleasedShareText(song: Pick<Song, 'title' | 'artist'>): string {
  return `Listen to ${song.title} by ${song.artist} on SibaTune 🔥 ${buildReleasedShareUrl(song)}`;
}
