export type RepeatMode = 'off' | 'shuffle' | 'repeat-all' | 'repeat-one';

export type NavTab = 'home' | 'search' | 'music' | 'videos' | 'profile';

export interface Song {
  id: string;
  title: string;
  artist: string;
  link: string;
  pinned: boolean;
  coverDataUrl?: string;
  isInstrumental?: boolean;
  lyrics?: string;
  addedAt: number;
  kind?: 'song' | 'beat';
  isOnlineResult?: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  artist: string;
  coverDataUrl?: string;
  songIds: string[];
  createdAt: number;
}

export interface NewReleaseInfo {
  id: string;
  kind: 'song' | 'playlist';
  title: string;
  artist: string;
  coverDataUrl?: string;
  songCount?: number;
  notificationText?: string;
  createdAt: number;
}

export interface VideoItem {
  id: string;
  title: string;
  artist?: string;
  url: string;
  addedAt: number;
  isCatalogFeatured?: boolean;
}

export interface ArtistProfile {
  id: string;
  name: string;
  username?: string;
  subtitle: string;
  bio: string;
  imageUrl?: string;
  keywords: string[];
  isOwner?: boolean;
  followersCount?: number;
  followingCount?: number;
  monthlyListeners?: number;
  totalPlays?: number;
  songsCount?: number;
}

export interface SocialProfile {
  uid: string;
  displayName: string;
  username: string;
  bio: string;
  photoUrl: string;
  isOwner: boolean;
  isArtist: boolean;
  followersCount: number;
  followingCount: number;
  monthlyListeners: number;
  totalPlays: number;
  songsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FollowEdge {
  actorUid: string;
  targetUid: string;
  displayName: string;
  username: string;
  photoUrl: string;
  followersCount: number;
  isOwner: boolean;
  createdAt?: unknown;
}

export interface SongStats {
  songId: string;
  title: string;
  artist: string;
  artistProfileId: string;
  plays: number;
  likesCount: number;
}

export interface SongComment {
  commentId: string;
  songId: string;
  authorUid: string;
  authorName: string;
  authorUsername: string;
  authorPhotoUrl: string;
  authorFollowersCount: number;
  authorIsOwner: boolean;
  text: string;
  createdAtMs: number;
}

export interface OfflineAudioRecord {
  songId: string;
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  fileName: string;
  savedAt: number;
}
