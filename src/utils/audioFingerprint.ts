import type {Song, SyncedLyricLine} from '../types/music';

/**
 * Normalizes a string for fuzzy duplicate / copyright title + artist checks.
 */
export function normalizeTrackKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(feat\.?|ft\.?|official|audio|video|remix|prod\.?|instrumental|lyrics)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

/**
 * Extracts Title, Artist, Genre, and Album from MP3 filename & ID3v1 / ID3v2 header bytes in browser.
 */
export async function parseAudioFileMetadata(file: File): Promise<{
  title: string;
  artist: string;
  album: string;
  genre: string;
  durationSec: number;
}> {
  const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_]+/g, ' ').trim();
  let fallbackArtist = 'AYBULLO';
  let fallbackTitle = baseName || 'Untitled Track';

  const dashMatch = baseName.match(/^(.+?)\s+-\s+(.+)$/);
  if (dashMatch) {
    fallbackArtist = dashMatch[1].trim() || fallbackArtist;
    fallbackTitle = dashMatch[2].trim() || fallbackTitle;
  }

  let tagTitle = '';
  let tagArtist = '';
  let tagAlbum = '';

  try {
    // Check ID3v2 header at start of file (first 64KB)
    const headSlice = await file.slice(0, 65536).arrayBuffer();
    const headBytes = new Uint8Array(headSlice);
    if (headBytes[0] === 0x49 && headBytes[1] === 0x44 && headBytes[2] === 0x33) {
      const size =
        ((headBytes[6] & 0x7f) << 21) |
        ((headBytes[7] & 0x7f) << 14) |
        ((headBytes[8] & 0x7f) << 7) |
        (headBytes[9] & 0x7f);
      const limit = Math.min(headBytes.length, 10 + size);
      let pos = 10;
      const decoder = new TextDecoder('latin1');
      const utf8Decoder = new TextDecoder('utf-8');
      while (pos + 10 < limit) {
        const frameId = decoder.decode(headBytes.subarray(pos, pos + 4));
        if (!/^[A-Z0-9]{4}$/.test(frameId)) break;
        const frameSize =
          (headBytes[pos + 4] << 24) |
          (headBytes[pos + 5] << 16) |
          (headBytes[pos + 6] << 8) |
          headBytes[pos + 7];
        if (frameSize <= 0 || pos + 10 + frameSize > limit) break;
        const rawPayload = headBytes.subarray(pos + 10, pos + 10 + frameSize);
        if (rawPayload.length > 1) {
          const encoding = rawPayload[0];
          const textBytes = rawPayload.subarray(1);
          const decoded = (encoding === 3 ? utf8Decoder.decode(textBytes) : decoder.decode(textBytes))
            .replace(/\0/g, '')
            .trim();
          if (frameId === 'TIT2' && decoded) tagTitle = decoded;
          if (frameId === 'TPE1' && decoded) tagArtist = decoded;
          if (frameId === 'TALB' && decoded) tagAlbum = decoded;
        }
        pos += 10 + frameSize;
      }
    }

    // Fallback: Check ID3v1 tail (last 128 bytes)
    if (!tagTitle && file.size > 128) {
      const tailSlice = await file.slice(file.size - 128).arrayBuffer();
      const tailBytes = new Uint8Array(tailSlice);
      const dec = new TextDecoder('latin1');
      if (dec.decode(tailBytes.subarray(0, 3)) === 'TAG') {
        tagTitle = dec.decode(tailBytes.subarray(3, 33)).replace(/\0/g, '').trim();
        tagArtist = dec.decode(tailBytes.subarray(33, 63)).replace(/\0/g, '').trim();
        tagAlbum = dec.decode(tailBytes.subarray(63, 93)).replace(/\0/g, '').trim();
      }
    }
  } catch {
    // ID3 parsing optional
  }

  let durationSec = 0;
  try {
    durationSec = await new Promise<number>((resolve) => {
      const url = URL.createObjectURL(file);
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      let settled = false;
      const timer = window.setTimeout(() => {
        finish(0);
      }, 3000);
      const finish = (sec: number) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        audio.onloadedmetadata = null;
        audio.onerror = null;
        URL.revokeObjectURL(url);
        resolve(sec);
      };
      audio.onloadedmetadata = () => {
        const d = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
        finish(d);
      };
      audio.onerror = () => {
        finish(0);
      };
      audio.src = url;
    });
  } catch {
    durationSec = 0;
  }

  return {
    title: tagTitle || fallbackTitle,
    artist: tagArtist || fallbackArtist,
    album: tagAlbum || '',
    genre: 'Amapiano',
    durationSec,
  };
}

/**
 * Generates an acoustic + binary fingerprint for copyright duplicate protection across all uploads.
 */
export async function computeAudioFingerprint(file: File): Promise<string> {
  const head = await file.slice(0, 262144).arrayBuffer();
  const tail = file.size > 262144 ? await file.slice(file.size - 65536).arrayBuffer() : new ArrayBuffer(0);
  const combined = new Uint8Array(head.byteLength + tail.byteLength);
  combined.set(new Uint8Array(head), 0);
  if (tail.byteLength > 0) {
    combined.set(new Uint8Array(tail), head.byteLength);
  }

  let pcmQuantized = '';
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (AudioCtx && file.size <= 35 * 1024 * 1024) {
      const ctx = new AudioCtx();
      try {
        const bufSlice = await file.slice(0, Math.min(file.size, 1_500_000)).arrayBuffer();
        const decoded = await ctx.decodeAudioData(bufSlice.slice(0));
        const chan = decoded.getChannelData(0);
        const buckets = 24;
        const step = Math.max(1, Math.floor(chan.length / buckets));
        const levels: string[] = [];
        for (let i = 0; i < buckets; i++) {
          let energy = 0;
          const start = i * step;
          for (let j = start; j < Math.min(chan.length, start + step); j += 8) {
            energy += Math.abs(chan[j]);
          }
          levels.push(Math.min(15, Math.round((energy / Math.max(1, step / 8)) * 32)).toString(16));
        }
        pcmQuantized = levels.join('');
      } finally {
        await ctx.close().catch(() => {});
      }
    }
  } catch {
    // fallback to byte digest only
  }

  let byteDigest = '';
  if (crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', combined);
    byteDigest = Array.from(new Uint8Array(digest))
      .slice(0, 16)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } else {
    byteDigest = `${file.size.toString(16)}_${combined[0]?.toString(16) ?? '0'}`;
  }

  return `fp_${pcmQuantized ? `${pcmQuantized}_` : ''}${byteDigest}`;
}

export interface CopyrightCheckResult {
  matched: boolean;
  matchedSong?: Song;
  reason?: string;
}

/**
 * Checks an incoming upload against ALL songs on SibaTune (catalog, pinned, Firestore & user uploaded).
 */
export function checkGlobalCopyrightMatch(
  candidate: {
    title: string;
    artist: string;
    fingerprint: string;
  },
  existingSongs: Song[],
): CopyrightCheckResult {
  const targetTitleNorm = normalizeTrackKey(candidate.title);
  const targetArtistNorm = normalizeTrackKey(candidate.artist);
  const candidateByteHash = candidate.fingerprint.split('_').pop() || candidate.fingerprint;

  for (const existing of existingSongs) {
    // 1. Acoustic / Binary Fingerprint match
    if (existing.audioFingerprint) {
      const existingHash = existing.audioFingerprint.split('_').pop() || existing.audioFingerprint;
      if (existing.audioFingerprint === candidate.fingerprint || (candidateByteHash.length >= 12 && existingHash === candidateByteHash)) {
        return {
          matched: true,
          matchedSong: existing,
          reason: 'Audio waveform fingerprint matches existing track on SibaTune.',
        };
      }
    }

    // 2. Global Title + Artist match across all songs on platform
    const existingTitleNorm = normalizeTrackKey(existing.title);
    const existingArtistNorm = normalizeTrackKey(existing.artist);

    if (
      targetTitleNorm.length >= 4 &&
      (existingTitleNorm === targetTitleNorm ||
        existingTitleNorm.includes(targetTitleNorm) ||
        targetTitleNorm.includes(existingTitleNorm))
    ) {
      const artistOverlap =
        !targetArtistNorm ||
        !existingArtistNorm ||
        existingArtistNorm.includes(targetArtistNorm) ||
        targetArtistNorm.includes(existingArtistNorm) ||
        existingTitleNorm.includes(targetArtistNorm);
      if (artistOverlap) {
        return {
          matched: true,
          matchedSong: existing,
          reason: `Title & artist match existing track "${existing.title}" by ${existing.artist}.`,
        };
      }
    }
  }

  return {matched: false};
}

/**
 * Parses either LRC timestamps ([01:12.40] line) or pre-computed syncedLyrics into unified karaoke cues.
 */
export function resolveKaraokeCues(
  song: Song | null,
  fallbackDurationSec: number,
): SyncedLyricLine[] {
  if (!song) return [];
  if (Array.isArray(song.syncedLyrics) && song.syncedLyrics.length > 0) {
    return song.syncedLyrics;
  }
  const raw = (song.lyrics || '').trim();
  if (!raw) return [];

  const rawLines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (rawLines.length === 0) return [];

  const lrcPattern = /^\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]\s*(.*)$/;
  const hasLrc = rawLines.some((l) => lrcPattern.test(l));
  const totalDur = Math.max(30, song.durationSec || fallbackDurationSec || 195);

  if (hasLrc) {
    const parsed: Array<{timeSec: number; text: string}> = [];
    for (const line of rawLines) {
      const m = line.match(lrcPattern);
      if (m) {
        const secs = Number(m[1]) * 60 + Number(m[2]);
        if (m[3].trim()) {
          parsed.push({timeSec: secs, text: m[3].trim()});
        }
      }
    }
    parsed.sort((a, b) => a.timeSec - b.timeSec);
    return parsed.map((item, idx) => {
      const nextTime = parsed[idx + 1]?.timeSec ?? Math.min(totalDur, item.timeSec + 6);
      const endSec = Math.max(item.timeSec + 1.5, nextTime);
      const words = item.text.split(/\s+/).filter(Boolean);
      const step = (endSec - item.timeSec) / Math.max(1, words.length);
      return {
        timeSec: item.timeSec,
        endSec,
        text: item.text,
        words: words.map((w, wi) => ({
          timeSec: Number((item.timeSec + wi * step).toFixed(2)),
          word: w,
        })),
      };
    });
  }

  // Uniform vocal cadence distribution across track length
  const leadIn = Math.min(8, totalDur * 0.05);
  const span = Math.max(15, totalDur - leadIn - 3);
  const slot = span / rawLines.length;
  return rawLines.map((text, idx) => {
    const startSec = Number((leadIn + idx * slot).toFixed(2));
    const endSec = Number((leadIn + (idx + 1) * slot).toFixed(2));
    const words = text.split(/\s+/).filter(Boolean);
    const step = (endSec - startSec) / Math.max(1, words.length);
    return {
      timeSec: startSec,
      endSec,
      text,
      words: words.map((w, wi) => ({
        timeSec: Number((startSec + wi * step).toFixed(2)),
        word: w,
      })),
    };
  });
}
