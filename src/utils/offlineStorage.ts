import {PINNED_SONGS, PINNED_SONG_IDS} from '../data/pinnedSongs';
import type {NewReleaseInfo, OfflineAudioRecord, Playlist, Song, VideoItem} from '../types/music';

const DB_NAME = 'aybullo_offline_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'audio_files';

const ADDED_SONGS_KEY = 'aybullo_added_songs_v1';
const PLAYLISTS_KEY = 'aybullo_playlists_v1';
const LATEST_RELEASE_KEY = 'aybullo_latest_release_v1';
const VOLUME_KEY = 'aybullo_volume_v1';
const BEATS_KEY = 'aybullo_beats_v1';
const VIDEOS_KEY = 'aybullo_videos_v1';
const LYRICS_MAP_KEY = 'aybullo_song_lyrics_v1';
const LOVED_SONGS_KEY = 'aybullo_loved_songs_v1';
const LOVE_COUNTS_KEY = 'aybullo_love_counts_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {keyPath: 'songId'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open offline database.'));
  });
}

export async function requestPersistentStorage(): Promise<void> {
  try {
    if (navigator.storage && navigator.storage.persist) {
      await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported environments
  }
}

export async function saveAudioOffline(
  songId: string,
  blob: Blob,
  fileName: string,
): Promise<OfflineAudioRecord> {
  await requestPersistentStorage();
  const db = await openDB();
  const record: OfflineAudioRecord = {
    songId,
    blob,
    mimeType: blob.type || 'audio/mpeg',
    sizeBytes: blob.size,
    fileName,
    savedAt: Date.now(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(record);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Could not store audio offline.'));
    };
  });
}

export async function getOfflineAudio(songId: string): Promise<OfflineAudioRecord | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(songId);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as OfflineAudioRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Could not read offline audio.'));
    };
  });
}

export async function getAllOfflineMetadata(): Promise<
  Map<string, {sizeBytes: number; fileName: string; savedAt: number}>
> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      db.close();
      const map = new Map<string, {sizeBytes: number; fileName: string; savedAt: number}>();
      const records = (req.result as OfflineAudioRecord[]) ?? [];
      for (const rec of records) {
        map.set(rec.songId, {
          sizeBytes: rec.sizeBytes,
          fileName: rec.fileName,
          savedAt: rec.savedAt,
        });
      }
      resolve(map);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Could not list offline audio.'));
    };
  });
}

export async function deleteOfflineAudio(songId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(songId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to remove offline audio.'));
    };
  });
}

export function loadUserAddedSongs(): Song[] {
  try {
    const raw = localStorage.getItem(ADDED_SONGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Song[];
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed
      .filter(
        (item) =>
          item &&
          item.id &&
          !PINNED_SONG_IDS.has(item.id) &&
          !(item.title || '').toLowerCase().includes('akukholula'),
      )
      .map((item) => ({
        ...item,
        pinned: false,
        kind: 'song' as const,
        mediaType: item.mediaType ?? 'music',
        releaseAtMs: typeof item.releaseAtMs === 'number' ? item.releaseAtMs : undefined,
      }));
    if (cleaned.length !== parsed.length) {
      try {
        localStorage.setItem(ADDED_SONGS_KEY, JSON.stringify(cleaned));
      } catch {
        // Ignore quota issues
      }
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveUserAddedSongs(songs: Song[]): void {
  try {
    const nonPinned = songs.filter(
      (s) =>
        !PINNED_SONG_IDS.has(s.id) &&
        !s.pinned &&
        !(s.title || '').toLowerCase().includes('akukholula'),
    );
    localStorage.setItem(ADDED_SONGS_KEY, JSON.stringify(nonPinned));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadPlaylists(): Playlist[] {
  try {
    const raw = localStorage.getItem(PLAYLISTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Playlist[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePlaylists(playlists: Playlist[]): void {
  try {
    localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists));
  } catch {
    // Ignore quota issues
  }
}

export function loadLatestRelease(): NewReleaseInfo | null {
  try {
    const raw = localStorage.getItem(LATEST_RELEASE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as NewReleaseInfo;
    return parsed && parsed.title ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLatestReleaseLocal(release: NewReleaseInfo): void {
  try {
    localStorage.setItem(LATEST_RELEASE_KEY, JSON.stringify(release));
  } catch {
    // Ignore quota issues
  }
}

export function loadSavedVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    if (!raw) return 1;
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0 && num <= 1) return num;
    return 1;
  } catch {
    return 1;
  }
}

export function saveVolumeLocal(volume: number): void {
  try {
    localStorage.setItem(VOLUME_KEY, String(Math.max(0, Math.min(1, volume))));
  } catch {
    // Ignore
  }
}

export function loadBeats(): Song[] {
  try {
    const raw = localStorage.getItem(BEATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Song[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({...item, pinned: false, kind: 'beat'}));
  } catch {
    return [];
  }
}

export function saveBeats(beats: Song[]): void {
  try {
    localStorage.setItem(BEATS_KEY, JSON.stringify(beats));
  } catch {
    // Ignore quota issues
  }
}

export function loadVideos(): VideoItem[] {
  try {
    const raw = localStorage.getItem(VIDEOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as VideoItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVideos(videos: VideoItem[]): void {
  try {
    localStorage.setItem(VIDEOS_KEY, JSON.stringify(videos));
  } catch {
    // Ignore quota issues
  }
}

export function loadLyricsMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(LYRICS_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSongLyrics(songId: string, lyrics: string): Record<string, string> {
  const map = loadLyricsMap();
  const next = {...map, [songId]: lyrics};
  try {
    localStorage.setItem(LYRICS_MAP_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

export function loadLovedSongIds(): string[] {
  try {
    const raw = localStorage.getItem(LOVED_SONGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveLovedSongIds(ids: string[]): void {
  try {
    localStorage.setItem(LOVED_SONGS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore quota issues
  }
}

export function loadLoveCounts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LOVE_COUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLoveCounts(counts: Record<string, number>): void {
  try {
    localStorage.setItem(LOVE_COUNTS_KEY, JSON.stringify(counts));
  } catch {
    // Ignore quota issues
  }
}

export function getMergedSongList(addedSongs: Song[], lyricsMap: Record<string, string>): Song[] {
  const pinnedWithLyrics = PINNED_SONGS.filter(
    (s) => !(s.title || '').toLowerCase().includes('akukholula'),
  ).map((song) => ({
    ...song,
    lyrics: lyricsMap[song.id] ?? song.lyrics ?? '',
  }));
  const userWithLyrics = addedSongs
    .filter(
      (s) =>
        !PINNED_SONG_IDS.has(s.id) &&
        !(s.title || '').toLowerCase().includes('akukholula'),
    )
    .map((song) => ({
      ...song,
      pinned: false,
      lyrics: lyricsMap[song.id] ?? song.lyrics ?? '',
    }));
  return [...pinnedWithLyrics, ...userWithLyrics];
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
