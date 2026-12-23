export interface AppConfig {
  currentVersion: string;
  latestVersion: string;
  forceUpdate: boolean;
  whatsNew: string[];
  storeUrl?: string;
}

/**
 * Ready to sync with Firebase Remote Config / Firestore later.
 * Content (songs, upcoming releases) loads live without triggering an update popup.
 */
export const APP_CONFIG: AppConfig = {
  currentVersion: '1.0.0',
  latestVersion: '1.0.0',
  forceUpdate: false,
  whatsNew: [],
  storeUrl: '',
};

const LATER_COUNT_KEY = 'sibatune_update_later_count_v1';
const LATER_VERSION_KEY = 'sibatune_update_later_version_v1';
export const MAX_UPDATE_LATER_TAPS = 3;

export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function getUpdateLaterCount(latestVersion: string): number {
  try {
    const storedVer = localStorage.getItem(LATER_VERSION_KEY);
    if (storedVer !== latestVersion) return 0;
    const raw = Number(localStorage.getItem(LATER_COUNT_KEY) || '0');
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  } catch {
    return 0;
  }
}

export function incrementUpdateLaterCount(latestVersion: string): number {
  const next = getUpdateLaterCount(latestVersion) + 1;
  try {
    localStorage.setItem(LATER_VERSION_KEY, latestVersion);
    localStorage.setItem(LATER_COUNT_KEY, String(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function resetUpdateLaterCount(): void {
  try {
    localStorage.removeItem(LATER_COUNT_KEY);
    localStorage.removeItem(LATER_VERSION_KEY);
  } catch {
    // ignore storage errors
  }
}
