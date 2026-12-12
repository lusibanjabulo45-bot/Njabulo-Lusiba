import type {SocialProfile} from '../types/music';

export const OWNER_EMAIL = 'lusibanjabulo45@gmail.com';
export const OWNER_PROFILE_ID = 'aybullo-owner';

export const OWNER_CANONICAL_PROFILE: SocialProfile = {
  uid: OWNER_PROFILE_ID,
  displayName: 'AYBULLO',
  username: 'aybullo',
  bio: 'Official AYBULLO - Owner. Music, Luxury Lifestyle, Makhedama.',
  photoUrl: '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg',
  isOwner: true,
  isArtist: true,
  followersCount: 908000,
  followingCount: 12,
  monthlyListeners: 908000,
  totalPlays: 1000000,
  songsCount: 5,
};

export const SEED_ARTIST_PROFILES: SocialProfile[] = [
  OWNER_CANONICAL_PROFILE,
  {
    uid: 'artist-nombuso',
    displayName: 'Nombuso',
    username: 'nombuso',
    bio: "Featured vocalist on AYBULLO hits including Udlala Ngam, Imali, and Asinavalo.",
    photoUrl: '',
    isOwner: false,
    isArtist: true,
    followersCount: 0,
    followingCount: 0,
    monthlyListeners: 142000,
    totalPlays: 215000,
    songsCount: 3,
  },
  {
    uid: 'artist-bablusiba',
    displayName: "BAB'LUSIBA",
    username: 'bablusiba',
    bio: "Official home of AYBULLO's pinned releases, beats, videos, and MAKHEDAMA.",
    photoUrl: '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg',
    isOwner: false,
    isArtist: true,
    followersCount: 0,
    followingCount: 0,
    monthlyListeners: 89000,
    totalPlays: 140000,
    songsCount: 5,
  },
];

export const SEED_PROFILE_MAP: Record<string, SocialProfile> = {
  [OWNER_PROFILE_ID]: OWNER_CANONICAL_PROFILE,
  'artist-aybullo': OWNER_CANONICAL_PROFILE,
  'artist-nombuso': SEED_ARTIST_PROFILES[1],
  'artist-bablusiba': SEED_ARTIST_PROFILES[2],
};

export function mapArtistIdToProfileId(artistId: string): string {
  if (artistId === 'artist-aybullo' || artistId === OWNER_PROFILE_ID) {
    return OWNER_PROFILE_ID;
  }
  return artistId;
}

export function resolveArtistProfileIdFromName(artistName: string): string {
  const lower = artistName.toLowerCase();
  if (lower.includes('aybullo') || lower.includes('bab')) {
    return OWNER_PROFILE_ID;
  }
  if (lower.includes('nombuso')) {
    return 'artist-nombuso';
  }
  return OWNER_PROFILE_ID;
}

export function applyCanonicalFloors(profile: SocialProfile): SocialProfile {
  if (profile.uid === OWNER_PROFILE_ID || profile.isOwner) {
    return {
      ...profile,
      uid: OWNER_PROFILE_ID,
      displayName: profile.displayName || OWNER_CANONICAL_PROFILE.displayName,
      username: 'aybullo',
      bio: profile.bio || OWNER_CANONICAL_PROFILE.bio,
      photoUrl: profile.photoUrl || OWNER_CANONICAL_PROFILE.photoUrl,
      isOwner: true,
      isArtist: true,
      followersCount: Math.max(OWNER_CANONICAL_PROFILE.followersCount, profile.followersCount || 0),
      followingCount: Math.max(OWNER_CANONICAL_PROFILE.followingCount, profile.followingCount || 0),
      monthlyListeners: Math.max(OWNER_CANONICAL_PROFILE.monthlyListeners, profile.monthlyListeners || 0),
      totalPlays: Math.max(OWNER_CANONICAL_PROFILE.totalPlays, profile.totalPlays || 0),
      songsCount: Math.max(OWNER_CANONICAL_PROFILE.songsCount, profile.songsCount || 0),
    };
  }
  if (profile.uid === 'artist-nombuso') {
    return {
      ...profile,
      monthlyListeners: Math.max(142000, profile.monthlyListeners || 0),
      totalPlays: Math.max(215000, profile.totalPlays || 0),
      songsCount: Math.max(3, profile.songsCount || 0),
    };
  }
  if (profile.uid === 'artist-bablusiba') {
    return {
      ...profile,
      monthlyListeners: Math.max(89000, profile.monthlyListeners || 0),
      totalPlays: Math.max(140000, profile.totalPlays || 0),
      songsCount: Math.max(5, profile.songsCount || 0),
    };
  }
  return profile;
}

export function isProfileVerified(profile: {
  isOwner?: boolean;
  followersCount?: number;
  uid?: string;
}): boolean {
  if (profile.isOwner || profile.uid === OWNER_PROFILE_ID || profile.uid === 'artist-aybullo') {
    return true;
  }
  return (profile.followersCount ?? 0) >= 1000;
}

export function formatCompactCount(raw: number | undefined): string {
  const n = Math.max(0, Math.floor(raw ?? 0));
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    const formatted = m >= 10 || Number.isInteger(m) ? Math.round(m).toString() : m.toFixed(1).replace(/\.0$/, '');
    return `${formatted}M`;
  }
  if (n >= 10_000) {
    return `${Math.round(n / 1_000)}K`;
  }
  if (n >= 1_000) {
    const k = n / 1_000;
    const formatted = Number.isInteger(k) ? k.toString() : k.toFixed(1).replace(/\.0$/, '');
    return `${formatted}K`;
  }
  return n.toLocaleString();
}

export function sanitizeUsername(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 28);
  return cleaned.length >= 2 ? cleaned : `fan${Math.floor(1000 + Math.random() * 9000)}`;
}

export function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
