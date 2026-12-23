import type {User} from 'firebase/auth';
import type {SocialProfile} from '../types/music';

export type GreetingPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export interface JohannesburgTimeInfo {
  period: GreetingPeriod;
  label: string;
  dateKey: string;
  hour: number;
}

const LAST_PERIOD_KEY = 'lastGreetingPeriod';
const LAST_DATE_KEY = 'lastGreetingDate';
const OFFICIAL_BRAND_EMAIL = 'sibatune@gmail.com';

export function getJohannesburgTimeInfo(now = new Date()): JohannesburgTimeInfo {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Johannesburg',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    });
    const parts = formatter.formatToParts(now);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value || '';

    const year = get('year') || String(now.getUTCFullYear());
    const month = get('month') || String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = get('day') || String(now.getUTCDate()).padStart(2, '0');
    const hourNum = Number.parseInt(get('hour'), 10);
    const hour = Number.isFinite(hourNum) ? hourNum % 24 : (now.getUTCHours() + 2) % 24;
    const dateKey = `${year}-${month}-${day}`;

    if (hour >= 5 && hour <= 11) {
      return {period: 'morning', label: 'Good Morning', dateKey, hour};
    }
    if (hour >= 12 && hour <= 16) {
      return {period: 'afternoon', label: 'Good Afternoon', dateKey, hour};
    }
    if (hour >= 17 && hour <= 20) {
      return {period: 'evening', label: 'Good Evening', dateKey, hour};
    }
    return {period: 'night', label: 'Good Night', dateKey, hour};
  } catch {
    const hour = (now.getUTCHours() + 2) % 24;
    const dateKey = now.toISOString().slice(0, 10);
    if (hour >= 5 && hour <= 11) return {period: 'morning', label: 'Good Morning', dateKey, hour};
    if (hour >= 12 && hour <= 16) return {period: 'afternoon', label: 'Good Afternoon', dateKey, hour};
    if (hour >= 17 && hour <= 20) return {period: 'evening', label: 'Good Evening', dateKey, hour};
    return {period: 'night', label: 'Good Night', dateKey, hour};
  }
}

function isPlaceholderName(raw: string): boolean {
  const lower = raw.trim().toLowerCase();
  return (
    !lower ||
    lower === 'aybullo' ||
    lower === 'aybullo fan' ||
    lower === 'guest' ||
    lower === 'listener' ||
    lower === 'fan'
  );
}

export function resolveGreetingName(
  firebaseUser: User | null,
  currentProfile: SocialProfile | null,
): string | null {
  if (!firebaseUser) return null;

  const emailLower = (firebaseUser.email || '').trim().toLowerCase();
  if (emailLower === OFFICIAL_BRAND_EMAIL) {
    return 'AYBULLO';
  }

  const profileName = (currentProfile?.displayName || '').trim();
  if (profileName && !isPlaceholderName(profileName)) {
    return profileName.split(/\s+/)[0] || profileName;
  }

  const authName = (firebaseUser.displayName || '').trim();
  if (authName && !isPlaceholderName(authName)) {
    return authName.split(/\s+/)[0] || authName;
  }

  const username = (currentProfile?.username || '').trim().replace(/^@+/, '');
  if (username && !isPlaceholderName(username)) {
    return username;
  }

  return null;
}

export function formatGreetingText(
  label: string,
  name: string | null,
): string {
  if (name && name.trim()) {
    return `${label}, ${name.trim()} 👋`;
  }
  return `${label} 👋`;
}

export function shouldShowGreetingNow(info: JohannesburgTimeInfo): boolean {
  try {
    const savedPeriod = localStorage.getItem(LAST_PERIOD_KEY);
    const savedDate = localStorage.getItem(LAST_DATE_KEY);
    return !(savedPeriod === info.period && savedDate === info.dateKey);
  } catch {
    return false;
  }
}

export function markGreetingShown(info: JohannesburgTimeInfo): void {
  try {
    localStorage.setItem(LAST_PERIOD_KEY, info.period);
    localStorage.setItem(LAST_DATE_KEY, info.dateKey);
  } catch {
    // ignore storage quota
  }
}
