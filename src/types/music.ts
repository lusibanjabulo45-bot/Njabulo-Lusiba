export type RepeatMode = 'off' | 'shuffle' | 'repeat-all' | 'repeat-one';

export type NavTab = 'home' | 'search' | 'library' | 'premium' | 'create' | 'profile';

export type MediaContentType = 'music' | 'audiobook';

export type AudiobookCategory = 'Story' | 'Motivation' | 'History' | 'Comedy';

export interface AudiobookChapter {
  id: string;
  number: number;
  title: string;
  audioUrl: string;
  durationSec?: number;
}

export interface SyncedLyricWord {
  timeSec: number;
  word: string;
}

export type BeatPriceOption = 'FREE' | 'R50' | 'R100' | 'R200';

export type BeatMoodOption =
  | 'Amapiano'
  | 'Hip Hop'
  | 'Afrobeat'
  | 'Gospel'
  | 'House'
  | 'Other';

export interface SyncedLyricLine {
  timeSec: number;
  endSec: number;
  text: string;
  words?: SyncedLyricWord[];
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  link: string;
  pinned: boolean;
  coverDataUrl?: string;
  isInstrumental?: boolean;
  lyrics?: string;
  syncedLyrics?: SyncedLyricLine[];
  language?: string;
  genre?: string;
  featuredArtists?: string;
  producers?: string;
  moods?: string[];
  isExplicit?: boolean;
  description?: string;
  isrc?: string;
  upc?: string;
  recordLabel?: string;
  album?: string;
  releaseDate?: string;
  releaseAtMs?: number;
  mediaType?: MediaContentType;
  publisher?: string;
  locationTag?: string;
  durationSec?: number;
  audioFingerprint?: string;
  isUploaded?: boolean;
  uploaderUid?: string;
  uploaderEmail?: string;
  addedAt: number;
  kind?: 'song' | 'beat';
  beatPrice?: BeatPriceOption;
  bpm?: number;
  author?: string;
  narrator?: string;
  category?: AudiobookCategory;
  chapters?: AudiobookChapter[];
  isPremiumOnly?: boolean;
  isArchived?: boolean;
  previewAudioUrl?: string;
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
  weeklyPlays?: number;
  monthlyPlays?: number;
  likesCount: number;
  reupsCount?: number;
  playlistAddsCount?: number;
  genre?: string;
  featuredArtists?: string;
  producers?: string;
  moods?: string[];
  isExplicit?: boolean;
  description?: string;
  isrc?: string;
  upc?: string;
  recordLabel?: string;
  album?: string;
  releaseDate?: string;
  releaseAtMs?: number;
  mediaType?: MediaContentType;
  publisher?: string;
  locationTag?: string;
  coverDataUrl?: string;
  audioUrl?: string;
  audioFingerprint?: string;
  lyrics?: string;
  syncedLyrics?: SyncedLyricLine[];
  language?: string;
  durationSec?: number;
  isUploaded?: boolean;
  uploaderUid?: string;
  uploaderEmail?: string;
  kind?: 'song' | 'beat';
  beatPrice?: BeatPriceOption;
  bpm?: number;
  author?: string;
  narrator?: string;
  category?: AudiobookCategory;
  chapters?: AudiobookChapter[];
  isPremiumOnly?: boolean;
  isArchived?: boolean;
  previewAudioUrl?: string;
  createdAtMs?: number;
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

export interface UserDownloadRecord {
  songId: string;
  title: string;
  artist: string;
  coverDataUrl?: string;
  sizeBytes?: number;
  savedAtMs: number;
}

export interface OfflineAudioRecord {
  songId: string;
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  fileName: string;
  savedAt: number;
}

export interface BeatChatThread {
  chatId: string;
  beatId: string;
  beatTitle: string;
  beatPrice: BeatPriceOption;
  beatMood?: string;
  beatCoverDataUrl?: string;
  buyerUid: string;
  buyerName: string;
  buyerUsername: string;
  buyerPhotoUrl: string;
  producerUid: string;
  producerName: string;
  producerUsername: string;
  producerPhotoUrl: string;
  lastMessage: string;
  updatedAtMs: number;
}

export interface BeatChatMessage {
  messageId: string;
  chatId: string;
  senderUid: string;
  senderName: string;
  senderPhotoUrl: string;
  text: string;
  createdAtMs: number;
}
