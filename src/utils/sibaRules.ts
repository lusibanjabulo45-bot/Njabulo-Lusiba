import type {SocialProfile, Song, SongStats} from '../types/music';
import {mapArtistIdToProfileId} from '../data/socialSeed';

export const SA_PROVINCES = [
  'Gauteng',
  'KZN',
  'Western Cape',
  'Mpumalanga',
  'Eastern Cape',
  'Free State',
  'Limpopo',
  'North West',
  'Northern Cape',
] as const;

export type SAProvince = (typeof SA_PROVINCES)[number];

export const SEARCH_PROVINCE_CHIPS_BASE = ['Gauteng', 'KZN', 'Western Cape', 'All SA'] as const;

const USER_PROVINCE_STORAGE_KEY = 'sibatune_user_province_v1';

const PROVINCE_ALIASES: Array<{match: string[]; normalized: SAProvince}> = [
  {match: ['gauteng', 'johannesburg', 'joburg', 'jhb', 'pretoria', 'soweto', 'sandton', 'gp'], normalized: 'Gauteng'},
  {match: ['kwazulu-natal', 'kwazulu natal', 'kzn', 'durban', 'pietermaritzburg', 'umhlanga'], normalized: 'KZN'},
  {match: ['western cape', 'cape town', 'stellenbosch', 'wc'], normalized: 'Western Cape'},
  {match: ['mpumalanga', 'mbombela', 'nelspruit', 'witbank', 'emalahleni', 'secunda', 'mp'], normalized: 'Mpumalanga'},
  {match: ['eastern cape', 'gqeberha', 'port elizabeth', 'east london', 'mthatha', 'ec'], normalized: 'Eastern Cape'},
  {match: ['free state', 'bloemfontein', 'welkom', 'fs'], normalized: 'Free State'},
  {match: ['limpopo', 'polokwane', 'tzaneen', 'lp'], normalized: 'Limpopo'},
  {match: ['north west', 'mahikeng', 'rustenburg', 'nw'], normalized: 'North West'},
  {match: ['northern cape', 'kimberley', 'nc'], normalized: 'Northern Cape'},
];

export function normalizeProvince(raw?: string | null): SAProvince | '' {
  const cleaned = (raw || '').trim().toLowerCase();
  if (!cleaned) return '';
  for (const entry of PROVINCE_ALIASES) {
    if (entry.match.some((token) => cleaned === token || cleaned.includes(token))) {
      return entry.normalized;
    }
  }
  return '';
}

export function loadUserProvince(): SAProvince {
  try {
    const saved = localStorage.getItem(USER_PROVINCE_STORAGE_KEY);
    const normalized = normalizeProvince(saved);
    if (normalized) return normalized;
  } catch {
    // ignore storage errors
  }
  return 'Gauteng';
}

export function saveUserProvince(province: SAProvince): void {
  try {
    localStorage.setItem(USER_PROVINCE_STORAGE_KEY, province);
  } catch {
    // ignore storage errors
  }
}

export function extractSongProvince(
  song: Song,
  profilesMap?: Record<string, SocialProfile>,
): SAProvince | '' {
  const fromTag = normalizeProvince(song.locationTag);
  if (fromTag) return fromTag;

  if (profilesMap) {
    const ownerProfile = song.uploaderUid ? profilesMap[song.uploaderUid] : undefined;
    const fromOwnerBio = normalizeProvince(ownerProfile?.bio);
    if (fromOwnerBio) return fromOwnerBio;

    const artistKey = song.artist.trim().toLowerCase();
    const matchedProfile = Object.values(profilesMap).find(
      (p) =>
        p.displayName.trim().toLowerCase() === artistKey ||
        p.username.trim().toLowerCase() === artistKey,
    );
    const fromArtistBio = normalizeProvince(matchedProfile?.bio);
    if (fromArtistBio) return fromArtistBio;
  }

  return '';
}

export function genreMatchesHomeFilter(song: Song, filter: string | null): boolean {
  if (!filter || filter === 'All') return true;
  const target = filter.toLowerCase();
  const g = (song.genre || '').toLowerCase();
  const moods = (song.moods || []).join(' ').toLowerCase();
  const haystack = `${g} ${moods}`;
  if (target === 'hip-hop') {
    return haystack.includes('hip-hop') || haystack.includes('hip hop') || haystack.includes('hiphop') || haystack.includes('rap');
  }
  if (target === 'afrobeat') {
    return haystack.includes('afrobeat') || haystack.includes('afrosound') || haystack.includes('afro pop') || haystack.includes('afropop') || haystack.includes('afro house');
  }
  return haystack.includes(target);
}

export function formatPlaysLabel(plays?: number | null): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(plays) ? (plays as number) : 0));
  if (safe === 0) return '0 plays';
  if (safe === 1) return '1 play';
  return `${safe.toLocaleString('en-ZA').replace(/,/g, ' ')} plays`;
}

export function formatWaitingLabel(count?: number | null): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? (count as number) : 0));
  if (safe === 0) return 'Be first to wait';
  return `${safe.toLocaleString('en-ZA').replace(/,/g, ' ')} waiting`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Trending ranking formula: plays, likes, shares (reups), waiting taps in last 24h
 * plus subtle freshness boost so new artists can break through naturally.
 */
export function computeTrendingScore(
  song: Song,
  stats: SongStats | undefined,
  playsOverride: number | undefined,
  nowMs: number,
  waitingCount = 0,
): number {
  const plays = Math.max(playsOverride ?? 0, stats?.plays ?? 0);
  const weeklyPlays = stats?.weeklyPlays ?? 0;
  const likes = stats?.likesCount ?? 0;
  const shares = stats?.reupsCount ?? 0;
  const addedAt = song.addedAt || stats?.createdAtMs || 0;
  const ageMs = addedAt > 1_000_000_000_000 ? Math.max(0, nowMs - addedAt) : DAY_MS * 30;
  const isLast24h = ageMs <= DAY_MS;
  const recencyMultiplier = isLast24h ? 1.5 : ageMs <= DAY_MS * 7 ? 1.15 : 1.0;

  const baseEngagement =
    plays * 1.0 +
    weeklyPlays * 0.6 +
    likes * 3.0 +
    shares * 4.0 +
    waitingCount * 2.5;

  const freshnessScore = isLast24h ? 18 : ageMs <= DAY_MS * 7 ? 6 : 0;
  return baseEngagement * recencyMultiplier + freshnessScore;
}

export interface SmartMixResult {
  items: Song[];
  /** True if the user's province had no releases yet (kept strictly internal; never show % to users) */
  provinceColdStart: boolean;
}

/**
 * Hidden smart mix for Home discovery (never display percentages in UI):
 * - 40% user province new drops (new artist in user's province gets local boost)
 * - 40% South Africa trending
 * - 20% followed artists / favourite genres (cold start fills from SA trending)
 */
export function buildSmartHomeMix(params: {
  songs: Song[];
  userProvince: SAProvince;
  followedArtistIds: Set<string>;
  likedGenres: Set<string>;
  songStatsMap: Record<string, SongStats>;
  songPlaysMap: Record<string, number>;
  waitlistCounts?: Record<string, number>;
  profilesMap?: Record<string, SocialProfile>;
  nowMs: number;
  maxItems?: number;
}): SmartMixResult {
  const {
    songs,
    userProvince,
    followedArtistIds,
    likedGenres,
    songStatsMap,
    songPlaysMap,
    waitlistCounts,
    profilesMap,
    nowMs,
    maxItems = 10,
  } = params;

  const releasedMusic = songs.filter(
    (s) => s.kind !== 'beat' && s.mediaType !== 'audiobook' && !(s.releaseAtMs && s.releaseAtMs > nowMs),
  );
  if (releasedMusic.length === 0) {
    return {items: [], provinceColdStart: true};
  }

  const scoreOf = (s: Song) =>
    computeTrendingScore(
      s,
      songStatsMap[s.id],
      songPlaysMap[s.id],
      nowMs,
      waitlistCounts?.[`song-${s.id}`] ?? 0,
    );

  // 1) Local province new drops (newest first, with trending tie-break)
  const provincePool = releasedMusic
    .filter((s) => extractSongProvince(s, profilesMap) === userProvince)
    .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0) || scoreOf(b) - scoreOf(a));

  // 2) South Africa trending (all provinces)
  const saTrendingPool = [...releasedMusic].sort(
    (a, b) => scoreOf(b) - scoreOf(a) || (b.addedAt || 0) - (a.addedAt || 0),
  );

  // 3) Followed artists / favourite genres
  const tastePool = releasedMusic
    .filter((s) => {
      const ownerMatch = s.uploaderUid && followedArtistIds.has(s.uploaderUid);
      const artistIdMatch = followedArtistIds.has(mapArtistIdToProfileId(s.artist.toLowerCase()));
      const g = (s.genre || '').trim().toLowerCase();
      const genreMatch = Boolean(g && likedGenres.has(g));
      return ownerMatch || artistIdMatch || genreMatch;
    })
    .sort((a, b) => scoreOf(b) - scoreOf(a) || (b.addedAt || 0) - (a.addedAt || 0));

  const targetLocal = Math.max(1, Math.round(maxItems * 0.4));
  const targetSa = Math.max(1, Math.round(maxItems * 0.4));
  const targetTaste = Math.max(1, maxItems - targetLocal - targetSa);

  const picked: Song[] = [];
  const seen = new Set<string>();

  const pushUnique = (list: Song[], limit: number) => {
    let added = 0;
    for (const item of list) {
      if (added >= limit || picked.length >= maxItems) break;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      picked.push(item);
      added += 1;
    }
  };

  // Interleave silently without exposing any mix weights
  pushUnique(provincePool, targetLocal);
  pushUnique(saTrendingPool, targetSa);
  // Cold start: if user follows nobody / has no taste history, taste slot falls back to SA trending
  pushUnique(tastePool.length > 0 ? tastePool : saTrendingPool, targetTaste);
  // Fill any remaining slots from SA trending so the feed is never sparse
  pushUnique(saTrendingPool, maxItems - picked.length);

  return {
    items: picked,
    provinceColdStart: provincePool.length === 0,
  };
}

export interface ProvinceChartResult {
  items: Song[];
  heading: string;
  isFallbackToSA: boolean;
}

export function buildProvinceChart(params: {
  songs: Song[];
  province: string;
  songStatsMap: Record<string, SongStats>;
  songPlaysMap: Record<string, number>;
  waitlistCounts?: Record<string, number>;
  profilesMap?: Record<string, SocialProfile>;
  nowMs: number;
  limit?: number;
}): ProvinceChartResult {
  const {
    songs,
    province,
    songStatsMap,
    songPlaysMap,
    waitlistCounts,
    profilesMap,
    nowMs,
    limit = 6,
  } = params;

  const released = songs.filter(
    (s) => s.kind !== 'beat' && s.mediaType !== 'audiobook' && !(s.releaseAtMs && s.releaseAtMs > nowMs),
  );

  const scoreOf = (s: Song) =>
    computeTrendingScore(
      s,
      songStatsMap[s.id],
      songPlaysMap[s.id],
      nowMs,
      waitlistCounts?.[`song-${s.id}`] ?? 0,
    );

  const saSorted = [...released].sort(
    (a, b) => scoreOf(b) - scoreOf(a) || (b.addedAt || 0) - (a.addedAt || 0),
  );

  if (province === 'All SA') {
    return {
      items: saSorted.slice(0, limit),
      heading: 'Trending SA',
      isFallbackToSA: false,
    };
  }

  const target = normalizeProvince(province) || province;
  const localMatches = saSorted.filter((s) => extractSongProvince(s, profilesMap) === target);

  if (localMatches.length === 0) {
    // Cold start ready: never show a blank section
    return {
      items: saSorted.slice(0, limit),
      heading: 'Trending SA',
      isFallbackToSA: true,
    };
  }

  return {
    items: localMatches.slice(0, limit),
    heading: `Trending in ${target}`,
    isFallbackToSA: false,
  };
}
