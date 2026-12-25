import 'dotenv/config';
import {GoogleGenAI} from '@google/genai';
import express from 'express';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {Readable} from 'node:stream';
import {fileURLToPath} from 'node:url';
import nodemailer from 'nodemailer';
import type * as WebPushType from 'web-push';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushType;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const VAPID_FILE = path.join(__dirname, '.aybullo-vapid.json');
const SUBS_FILE = path.join(__dirname, '.aybullo-push-subs.json');
const RELEASES_FILE = path.join(__dirname, '.aybullo-releases.json');
const UPLOADS_DIR = path.join(__dirname, '.aybullo-uploads');
const UPLOADED_SONGS_FILE = path.join(__dirname, '.aybullo-uploaded-songs.json');
const COPYRIGHT_ALERTS_FILE = path.join(__dirname, '.aybullo-copyright-alerts.json');
const STUDIO_STYLE_FILE = path.join(__dirname, '.aybullo-studio-style.json');
const WAITLIST_FILE = path.join(__dirname, '.sibatune-waitlist.json');
const FIREBASE_APPLET_CONFIG_FILE = path.join(__dirname, 'firebase-applet-config.json');
const OWNER_EMAIL_SERVERS = new Set(['lusibanjabulo45@gmail.com', 'sibatune@gmail.com']);

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, {recursive: true});
}

interface StoredRelease {
  id: string;
  kind: 'song' | 'playlist';
  title: string;
  artist: string;
  coverDataUrl?: string;
  songCount?: number;
  notificationText?: string;
  createdAt: number;
}

function getOrCreateVapidKeys(): {publicKey: string; privateKey: string} {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return {
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    };
  }
  try {
    if (fs.existsSync(VAPID_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8')) as {
        publicKey: string;
        privateKey: string;
      };
      if (parsed.publicKey && parsed.privateKey) return parsed;
    }
  } catch {
    // regenerate below
  }
  const generated = webpush.generateVAPIDKeys();
  try {
    fs.writeFileSync(VAPID_FILE, JSON.stringify(generated, null, 2));
  } catch {
    // ignore fs error
  }
  return generated;
}

function loadSubscriptions(): WebPushType.PushSubscription[] {
  try {
    if (!fs.existsSync(SUBS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(SUBS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSubscriptions(subs: WebPushType.PushSubscription[]): void {
  try {
    fs.writeFileSync(SUBS_FILE, JSON.stringify(subs, null, 2));
  } catch {
    // ignore fs error
  }
}

function loadLatestRelease(): StoredRelease | null {
  try {
    if (!fs.existsSync(RELEASES_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(RELEASES_FILE, 'utf8')) as StoredRelease;
    return parsed && parsed.title ? parsed : null;
  } catch {
    return null;
  }
}

function saveLatestRelease(release: StoredRelease): void {
  try {
    fs.writeFileSync(RELEASES_FILE, JSON.stringify(release, null, 2));
  } catch {
    // ignore fs error
  }
}

function loadStudioStyleServer(): Record<string, unknown> | null {
  try {
    if (!fs.existsSync(STUDIO_STYLE_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(STUDIO_STYLE_FILE, 'utf8'));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function saveStudioStyleServer(style: Record<string, unknown>): void {
  try {
    fs.writeFileSync(STUDIO_STYLE_FILE, JSON.stringify(style, null, 2));
  } catch {
    // ignore fs error
  }
}

async function verifyOwnerFirebaseIdToken(idToken: string): Promise<boolean> {
  if (!idToken) return false;
  try {
    const rawCfg = fs.readFileSync(FIREBASE_APPLET_CONFIG_FILE, 'utf8');
    const cfg = JSON.parse(rawCfg) as {apiKey?: string};
    if (!cfg.apiKey) return false;
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
      {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({idToken}),
      },
    );
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      users?: Array<{email?: string; emailVerified?: boolean}>;
    };
    const u = data.users?.[0];
    return Boolean(
      u &&
        u.email &&
        OWNER_EMAIL_SERVERS.has(u.email.trim().toLowerCase()) &&
        u.emailVerified === true,
    );
  } catch {
    return false;
  }
}

function isSafeExternalUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractDriveDownloadUrl(urlStr: string): string | null {
  const match = urlStr.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/uc?export=download&id=${match[1]}`;
  }
  const openMatch = urlStr.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (openMatch && openMatch[1]) {
    return `https://drive.google.com/uc?export=download&id=${openMatch[1]}`;
  }
  return null;
}

function extractAudioFromHtml(html: string, baseUrl: string): {audioUrl: string | null; title: string | null} {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : null;

  const patterns = [
    /<meta[^>]+property=["']og:audio(?::secure_url|:url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:audio(?::secure_url|:url)?["']/i,
    /<audio[^>]+src=["']([^"']+)["']/i,
    /<source[^>]+src=["']([^"']+\.(?:mp3|wav|m4a|ogg|aac|flac)(?:\?[^"']*)?)["']/i,
    /(https?:\/\/[^\s"'<>]+\.(?:mp3|wav|m4a|ogg|aac|flac)(?:\?[^\s"'<>]*)?)/i,
  ];

  for (const pattern of patterns) {
    const m = html.match(pattern);
    if (m && m[1]) {
      try {
        const resolved = new URL(m[1], baseUrl).toString();
        return {audioUrl: resolved, title};
      } catch {
        // ignore invalid match
      }
    }
  }

  return {audioUrl: null, title};
}

interface ServerAudiobookChapter {
  id: string;
  number: number;
  title: string;
  audioUrl: string;
  durationSec?: number;
}

interface ServerUploadedSongRecord {
  id: string;
  title: string;
  artist: string;
  author?: string;
  narrator?: string;
  category?: 'Story' | 'Motivation' | 'History' | 'Comedy';
  chapters?: ServerAudiobookChapter[];
  isPremiumOnly?: boolean;
  isArchived?: boolean;
  previewAudioUrl?: string;
  featuredArtists?: string;
  producers?: string;
  moods?: string[];
  isExplicit?: boolean;
  description?: string;
  isrc?: string;
  upc?: string;
  recordLabel?: string;
  album?: string;
  genre?: string;
  releaseDate?: string;
  releaseAtMs?: number;
  mediaType?: 'music' | 'audiobook';
  publisher?: string;
  link: string;
  coverDataUrl?: string;
  audioFingerprint?: string;
  lyrics?: string;
  syncedLyrics?: unknown[];
  language?: string;
  durationSec?: number;
  uploaderUid?: string;
  uploaderEmail?: string;
  kind?: 'song' | 'beat';
  beatPrice?: 'FREE' | 'R50' | 'R100' | 'R200';
  bpm?: number;
  addedAt: number;
}

function loadServerUploadedSongs(): ServerUploadedSongRecord[] {
  try {
    if (!fs.existsSync(UPLOADED_SONGS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(UPLOADED_SONGS_FILE, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    return (parsed as ServerUploadedSongRecord[]).filter(
      (s) => !(s.title || '').toLowerCase().includes('akukholula'),
    );
  } catch {
    return [];
  }
}

function saveServerUploadedSongs(list: ServerUploadedSongRecord[]): void {
  try {
    fs.writeFileSync(UPLOADED_SONGS_FILE, JSON.stringify(list, null, 2));
  } catch {
    // ignore fs error
  }
}

function loadWaitlist(): Record<string, string[]> {
  try {
    if (!fs.existsSync(WAITLIST_FILE)) return {};
    const parsed = JSON.parse(fs.readFileSync(WAITLIST_FILE, 'utf8'));
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        clean[k] = Array.from(new Set(v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveWaitlist(map: Record<string, string[]>): void {
  try {
    fs.writeFileSync(WAITLIST_FILE, JSON.stringify(map, null, 2));
  } catch {
    // ignore fs error
  }
}

function buildDeterministicKaraokeSync(rawLyrics: string, durationSec: number) {
  const lines = rawLyrics
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const total = Math.max(30, Number.isFinite(durationSec) && durationSec > 10 ? durationSec : 195);
  const leadIn = Math.min(8, total * 0.06);
  const usable = Math.max(15, total - leadIn - 4);
  const slot = usable / lines.length;

  return lines.map((line, i) => {
    const startSec = Number((leadIn + i * slot).toFixed(2));
    const endSec = Number((leadIn + (i + 1) * slot).toFixed(2));
    const words = line.split(/\s+/).filter(Boolean);
    const wordSlot = (endSec - startSec) / Math.max(1, words.length);
    return {
      timeSec: startSec,
      endSec,
      text: line,
      words: words.map((w, wi) => ({
        timeSec: Number((startSec + wi * wordSlot).toFixed(2)),
        word: w,
      })),
    };
  });
}

function detectLyricsLanguageLocal(text: string): string {
  const lower = text.toLowerCase();
  if (/\b(ngiyabonga|ngoba|uthando|imali|sengathi|phambili|asinavalo|uncedo|wena|mina|siyabonga|ngikhathele|khuleka|umhlaba)\b/.test(lower)) {
    return 'isiZulu';
  }
  if (/\b(ndiyabulela|mna|wena|kakhulu|intliziyo|ndiyakuthanda|uxolo|molweni|enkosi|umntu|ubomi)\b/.test(lower)) {
    return 'isiXhosa';
  }
  if (/\b(ke|le|ha|ke a leboga|lerato|moratuoa|dumela|kgotso|pelo|botshelo)\b/.test(lower)) {
    return 'Sesotho';
  }
  return 'English';
}

async function startServer() {
  const app = express();

  // Raw binary audio upload endpoint registered before JSON body parser so up to 250MB audio files stream fast
  app.post(
    '/api/uploads/audio',
    express.raw({type: ['audio/*', 'application/octet-stream'], limit: '250mb'}),
    (req, res) => {
      try {
        const buf = req.body as Buffer | undefined;
        if (!buf || !Buffer.isBuffer(buf) || buf.length === 0) {
          res.status(400).json({error: 'Empty audio upload'});
          return;
        }
        const rawName = typeof req.query.filename === 'string' ? req.query.filename : 'track.mp3';
        const extMatch = rawName
          .toLowerCase()
          .match(/\.(mp3|wav|m4a|ogg|aac|flac|aiff|aif|opus|webm)$/);
        const ext = extMatch ? extMatch[0] : '.mp3';
        const safeId = `trk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
        const destPath = path.join(UPLOADS_DIR, safeId);
        fs.writeFileSync(destPath, buf);
        res.json({
          ok: true,
          filename: safeId,
          audioUrl: `/api/uploads/${safeId}`,
          sizeBytes: buf.length,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to store uploaded audio';
        res.status(500).json({error: message});
      }
    },
  );

  // Serve full uploaded audio tracks with HTTP Range streaming for instant seeking & lock-screen playback
  app.get('/api/uploads/:filename', (req, res) => {
    const safeFile = path.basename(req.params.filename || '');
    const fullPath = path.join(UPLOADS_DIR, safeFile);
    if (!safeFile || !fs.existsSync(fullPath)) {
      res.status(404).json({error: 'Audio track not found'});
      return;
    }

    const stat = fs.statSync(fullPath);
    const total = stat.size;
    const ext = path.extname(safeFile).toLowerCase();
    const mime =
      ext === '.wav'
        ? 'audio/wav'
        : ext === '.m4a'
          ? 'audio/mp4'
          : ext === '.ogg'
            ? 'audio/ogg'
            : ext === '.flac'
              ? 'audio/flac'
              : ext === '.aiff' || ext === '.aif'
                ? 'audio/aiff'
                : ext === '.aac'
                  ? 'audio/aac'
                  : 'audio/mpeg';

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'public, max-age=31536000');

    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = Math.max(0, Number.parseInt(parts[0], 10) || 0);
      const end = parts[1] ? Math.min(total - 1, Number.parseInt(parts[1], 10)) : total - 1;
      if (start >= total || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', end - start + 1);
      fs.createReadStream(fullPath, {start, end}).pipe(res);
      return;
    }

    res.setHeader('Content-Length', total);
    fs.createReadStream(fullPath).pipe(res);
  });

  app.use(express.json({limit: '10mb'}));

  const vapidKeys = getOrCreateVapidKeys();
  webpush.setVapidDetails('mailto:aybullo@music.local', vapidKeys.publicKey, vapidKeys.privateKey);

  let subscriptions = loadSubscriptions();
  let latestRelease = loadLatestRelease();
  let currentStudioStyle = loadStudioStyleServer();
  const sseClients = new Set<express.Response>();
  const studioStyleSseClients = new Set<express.Response>();

  app.get('/api/studio-style', (_req, res) => {
    res.json({style: currentStudioStyle});
  });

  app.get('/api/studio-style/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    if (currentStudioStyle) {
      res.write(`data: ${JSON.stringify(currentStudioStyle)}\n\n`);
    }

    studioStyleSseClients.add(res);
    req.on('close', () => {
      studioStyleSseClients.delete(res);
    });
  });

  app.post('/api/studio-style', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const isOwner = await verifyOwnerFirebaseIdToken(token);
    if (!isOwner) {
      res.status(403).json({error: 'Only the verified AYBULLO owner can update Studio styles.'});
      return;
    }

    const body = req.body as {style?: Record<string, unknown>} | undefined;
    if (!body?.style || typeof body.style !== 'object') {
      res.status(400).json({error: 'Invalid studio style payload'});
      return;
    }

    const saved = {
      ...body.style,
      updatedAtMs: Date.now(),
    };
    currentStudioStyle = saved;
    saveStudioStyleServer(saved);

    for (const client of studioStyleSseClients) {
      try {
        client.write(`data: ${JSON.stringify(saved)}\n\n`);
      } catch {
        studioStyleSseClients.delete(client);
      }
    }

    res.json({ok: true, style: saved});
  });

  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({publicKey: vapidKeys.publicKey});
  });

  app.post('/api/push/subscribe', (req, res) => {
    const sub = req.body as WebPushType.PushSubscription | undefined;
    if (!sub || !sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
      res.status(400).json({error: 'Invalid push subscription'});
      return;
    }

    const exists = subscriptions.some((s) => s.endpoint === sub.endpoint);
    if (!exists) {
      subscriptions.push(sub);
      saveSubscriptions(subscriptions);
    }
    res.json({ok: true, subscriberCount: subscriptions.length});
  });

  app.get('/api/releases/latest', (_req, res) => {
    res.json({release: latestRelease});
  });

  app.get('/api/releases/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    if (latestRelease) {
      res.write(`data: ${JSON.stringify(latestRelease)}\n\n`);
    }

    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  app.post('/api/releases', async (req, res) => {
    const body = req.body as Partial<StoredRelease> | undefined;
    if (!body || !body.title || !body.artist) {
      res.status(400).json({error: 'Missing release title or artist'});
      return;
    }

    const customNotification =
      typeof body.notificationText === 'string' && body.notificationText.trim()
        ? body.notificationText.trim()
        : undefined;

    const release: StoredRelease = {
      id: body.id || `rel-${Date.now()}`,
      kind: body.kind === 'playlist' ? 'playlist' : 'song',
      title: String(body.title).trim(),
      artist: String(body.artist).trim(),
      coverDataUrl: typeof body.coverDataUrl === 'string' ? body.coverDataUrl : undefined,
      songCount: typeof body.songCount === 'number' ? body.songCount : undefined,
      notificationText: customNotification,
      createdAt: Date.now(),
    };

    latestRelease = release;
    saveLatestRelease(release);

    // Notify connected open clients via SSE
    for (const client of sseClients) {
      try {
        client.write(`data: ${JSON.stringify(release)}\n\n`);
      } catch {
        sseClients.delete(client);
      }
    }

    // Broadcast Web Push notification to all subscribed phones (even when app is closed)
    const notificationText = customNotification || `New Release from ${release.artist} - ${release.title}`;
    const payload = JSON.stringify({
      title: 'SibaTune',
      body: notificationText,
      url: '/',
    });

    const staleEndpoints = new Set<string>();
    let delivered = 0;

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(sub, payload);
          delivered += 1;
        } catch (err: unknown) {
          const statusCode = (err as {statusCode?: number})?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            staleEndpoints.add(sub.endpoint);
          }
        }
      }),
    );

    if (staleEndpoints.size > 0) {
      subscriptions = subscriptions.filter((s) => !staleEndpoints.has(s.endpoint));
      saveSubscriptions(subscriptions);
    }

    res.json({
      ok: true,
      release,
      notificationText,
      delivered,
      totalSubscribers: subscriptions.length,
    });
  });

  app.get('/api/upcoming/waitlist', (req, res) => {
    const uid = typeof req.query.uid === 'string' ? req.query.uid.trim() : '';
    const map = loadWaitlist();
    const counts: Record<string, number> = {};
    const notifiedIds: string[] = [];
    for (const [itemId, users] of Object.entries(map)) {
      counts[itemId] = users.length;
      if (uid && users.includes(uid)) {
        notifiedIds.push(itemId);
      }
    }
    res.json({counts, notifiedIds});
  });

  app.post('/api/upcoming/notify', (req, res) => {
    const body = req.body as {itemId?: string; uid?: string} | undefined;
    const itemId = typeof body?.itemId === 'string' ? body.itemId.trim().slice(0, 120) : '';
    const uid = typeof body?.uid === 'string' ? body.uid.trim().slice(0, 160) : '';
    if (!itemId || !uid) {
      res.status(400).json({error: 'itemId and uid are required'});
      return;
    }
    const map = loadWaitlist();
    const current = new Set(map[itemId] ?? []);
    let notified = false;
    if (current.has(uid)) {
      current.delete(uid);
      notified = false;
    } else {
      current.add(uid);
      notified = true;
    }
    map[itemId] = Array.from(current);
    saveWaitlist(map);
    res.json({ok: true, itemId, count: map[itemId].length, notified});
  });

  app.get('/api/uploaded-songs', (_req, res) => {
    res.json({songs: loadServerUploadedSongs()});
  });

  app.post('/api/uploaded-songs', (req, res) => {
    const body = req.body as Partial<ServerUploadedSongRecord> | undefined;
    if (!body || !body.id || !body.title || !body.artist || !body.link) {
      res.status(400).json({error: 'Invalid song metadata'});
      return;
    }
    const list = loadServerUploadedSongs();
    const idx = list.findIndex((s) => s.id === body.id);
    const validCategories = new Set(['Story', 'Motivation', 'History', 'Comedy']);
    const cleanChapters: ServerAudiobookChapter[] | undefined = Array.isArray(body.chapters)
      ? body.chapters
          .filter(
            (c): c is ServerAudiobookChapter =>
              Boolean(c && typeof c.title === 'string' && typeof c.audioUrl === 'string'),
          )
          .map((c, i) => ({
            id: typeof c.id === 'string' && c.id ? c.id : `ch-${i + 1}`,
            number: typeof c.number === 'number' ? c.number : i + 1,
            title: String(c.title).slice(0, 140),
            audioUrl: String(c.audioUrl),
            durationSec:
              typeof c.durationSec === 'number' && Number.isFinite(c.durationSec)
                ? c.durationSec
                : undefined,
          }))
      : undefined;

    const record: ServerUploadedSongRecord = {
      id: String(body.id),
      title: String(body.title).slice(0, 140),
      artist: String(body.artist).slice(0, 80),
      author: typeof body.author === 'string' ? body.author.slice(0, 120) : undefined,
      narrator: typeof body.narrator === 'string' ? body.narrator.slice(0, 120) : undefined,
      category:
        typeof body.category === 'string' && validCategories.has(body.category)
          ? (body.category as 'Story' | 'Motivation' | 'History' | 'Comedy')
          : undefined,
      chapters: cleanChapters,
      isPremiumOnly: typeof body.isPremiumOnly === 'boolean' ? body.isPremiumOnly : undefined,
      isArchived: typeof body.isArchived === 'boolean' ? body.isArchived : undefined,
      previewAudioUrl:
        typeof body.previewAudioUrl === 'string' ? body.previewAudioUrl.slice(0, 600) : undefined,
      featuredArtists:
        typeof body.featuredArtists === 'string' ? body.featuredArtists.slice(0, 140) : undefined,
      producers: typeof body.producers === 'string' ? body.producers.slice(0, 140) : undefined,
      moods: Array.isArray(body.moods)
        ? body.moods.filter((m): m is string => typeof m === 'string').slice(0, 10)
        : undefined,
      isExplicit: typeof body.isExplicit === 'boolean' ? body.isExplicit : undefined,
      description: typeof body.description === 'string' ? body.description.slice(0, 1200) : undefined,
      isrc: typeof body.isrc === 'string' ? body.isrc.slice(0, 40) : undefined,
      upc: typeof body.upc === 'string' ? body.upc.slice(0, 40) : undefined,
      recordLabel: typeof body.recordLabel === 'string' ? body.recordLabel.slice(0, 120) : undefined,
      album: typeof body.album === 'string' ? body.album.slice(0, 120) : '',
      genre: typeof body.genre === 'string' ? body.genre.slice(0, 60) : 'Amapiano',
      releaseDate: typeof body.releaseDate === 'string' ? body.releaseDate.slice(0, 40) : '',
      releaseAtMs: typeof body.releaseAtMs === 'number' && Number.isFinite(body.releaseAtMs) ? body.releaseAtMs : undefined,
      mediaType: body.mediaType === 'audiobook' ? 'audiobook' : 'music',
      publisher: typeof body.publisher === 'string' ? body.publisher.slice(0, 120) : '© / SibaTune',
      link: String(body.link),
      coverDataUrl: typeof body.coverDataUrl === 'string' ? body.coverDataUrl : undefined,
      audioFingerprint: typeof body.audioFingerprint === 'string' ? body.audioFingerprint : undefined,
      lyrics: typeof body.lyrics === 'string' ? body.lyrics : '',
      syncedLyrics: Array.isArray(body.syncedLyrics) ? body.syncedLyrics : [],
      language: typeof body.language === 'string' ? body.language : undefined,
      durationSec: typeof body.durationSec === 'number' ? body.durationSec : undefined,
      uploaderUid: typeof body.uploaderUid === 'string' ? body.uploaderUid : undefined,
      uploaderEmail: typeof body.uploaderEmail === 'string' ? body.uploaderEmail : undefined,
      kind: body.kind === 'beat' ? 'beat' : 'song',
      beatPrice:
        body.beatPrice === 'FREE' ||
        body.beatPrice === 'R50' ||
        body.beatPrice === 'R100' ||
        body.beatPrice === 'R200'
          ? body.beatPrice
          : undefined,
      bpm: typeof body.bpm === 'number' && Number.isFinite(body.bpm) ? Math.round(body.bpm) : undefined,
      addedAt: typeof body.addedAt === 'number' ? body.addedAt : Date.now(),
    };
    if (idx >= 0) list[idx] = record;
    else list.unshift(record);
    saveServerUploadedSongs(list);
    res.json({ok: true, song: record});
  });

  const deleteLocalUploadUrl = (rawUrl?: string): boolean => {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    if (!rawUrl.startsWith('/api/uploads/')) return false;
    const baseName = path.basename(rawUrl.slice('/api/uploads/'.length).split('?')[0]);
    if (!baseName || baseName === '.' || baseName === '..') return false;
    const fullPath = path.resolve(UPLOADS_DIR, baseName);
    const uploadsRoot = path.resolve(UPLOADS_DIR);
    if (!fullPath.startsWith(uploadsRoot + path.sep)) return false;
    try {
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        return true;
      }
    } catch {
      // ignore missing/locked file
    }
    return false;
  };

  app.post('/api/uploads/delete-file', (req, res) => {
    const body = req.body as {url?: string} | undefined;
    const deleted = deleteLocalUploadUrl(body?.url);
    res.json({ok: true, deleted});
  });

  app.delete('/api/uploaded-songs/:id', (req, res) => {
    const targetId = String(req.params.id || '').trim();
    if (!targetId) {
      res.status(400).json({error: 'Missing song id'});
      return;
    }
    const list = loadServerUploadedSongs();
    const target = list.find((s) => s.id === targetId);
    const urlsToDelete = new Set<string>();
    if (target) {
      if (target.link) urlsToDelete.add(target.link);
      if (target.previewAudioUrl) urlsToDelete.add(target.previewAudioUrl);
      if (target.coverDataUrl) urlsToDelete.add(target.coverDataUrl);
      if (Array.isArray(target.chapters)) {
        for (const ch of target.chapters) {
          if (ch?.audioUrl) urlsToDelete.add(ch.audioUrl);
        }
      }
    }
    let deletedFiles = 0;
    for (const u of urlsToDelete) {
      if (deleteLocalUploadUrl(u)) deletedFiles++;
    }
    const nextList = list.filter((s) => s.id !== targetId);
    saveServerUploadedSongs(nextList);
    res.json({ok: true, id: targetId, deletedFiles});
  });

  app.post('/api/lyrics/auto-sync', async (req, res) => {
    const body = req.body as
      | {title?: string; artist?: string; lyrics?: string; durationSec?: number}
      | undefined;
    const rawLyrics = (body?.lyrics || '').trim();
    const durationSec = Math.max(30, Number(body?.durationSec) || 195);

    if (!rawLyrics) {
      res.json({language: 'English', syncedLyrics: [], lines: []});
      return;
    }

    const fallbackLanguage = detectLyricsLanguageLocal(rawLyrics);
    const fallbackSynced = buildDeterministicKaraokeSync(rawLyrics, durationSec);

    if (!process.env.GEMINI_API_KEY) {
      res.json({
        language: fallbackLanguage,
        syncedLyrics: fallbackSynced,
        source: 'local',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
      });
      const prompt = `You are a music karaoke timing engine supporting English, isiZulu, isiXhosa, Sesotho, Setswana, and African music lyrics.
Song: "${body?.title || 'Track'}" by "${body?.artist || 'Artist'}"
Duration: ${Math.round(durationSec)} seconds.
Lyrics:
${rawLyrics}

Return ONLY raw JSON (no markdown fences) with schema:
{"language":"<detected language>","lines":[{"timeSec":number,"endSec":number,"text":"exact line"}]}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      const txt = (response.text || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(txt) as {
        language?: string;
        lines?: Array<{timeSec: number; endSec?: number; text: string}>;
      };
      if (parsed && Array.isArray(parsed.lines) && parsed.lines.length > 0) {
        const syncedLyrics = parsed.lines.map((line, i, arr) => {
          const start = Math.max(0, Math.min(durationSec - 1, Number(line.timeSec) || 0));
          const nextStart = arr[i + 1]?.timeSec ?? durationSec;
          const end = Math.max(start + 1.2, Math.min(durationSec, Number(line.endSec) || nextStart));
          const words = String(line.text || '').split(/\s+/).filter(Boolean);
          const wordStep = (end - start) / Math.max(1, words.length);
          return {
            timeSec: Number(start.toFixed(2)),
            endSec: Number(end.toFixed(2)),
            text: String(line.text || ''),
            words: words.map((w, wi) => ({
              timeSec: Number((start + wi * wordStep).toFixed(2)),
              word: w,
            })),
          };
        });
        res.json({
          language: parsed.language || fallbackLanguage,
          syncedLyrics,
          source: 'gemini',
        });
        return;
      }
    } catch {
      // fall back cleanly to deterministic timing
    }

    res.json({
      language: fallbackLanguage,
      syncedLyrics: fallbackSynced,
      source: 'local',
    });
  });

  app.post('/api/copyright/notify', async (req, res) => {
    const body = req.body as
      | {
          uploaderEmail?: string;
          uploaderName?: string;
          ownerEmail?: string;
          ownerName?: string;
          attemptedTitle?: string;
          matchedTitle?: string;
          matchedArtist?: string;
          reason?: string;
        }
      | undefined;

    const matchedTitle = (body?.matchedTitle || body?.attemptedTitle || 'Existing Track').trim();
    const uploaderMessage =
      "Your upload was rejected because this song matches an existing track on SibaTune. Uploading someone else's music is not allowed. For help or dispute, contact: sibatune@gmail.com - SibaTune © 2026 All Rights Reserved";
    const ownerMessage = `Someone tried to upload a song matching your song ${matchedTitle}. We rejected it to protect your copyright.`;

    const alertEntry = {
      id: `cp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      uploaderEmail: body?.uploaderEmail || 'unknown@uploader.local',
      uploaderName: body?.uploaderName || 'Uploader',
      ownerEmail: body?.ownerEmail || 'sibatune@gmail.com',
      ownerName: body?.ownerName || 'Original Owner',
      attemptedTitle: body?.attemptedTitle || matchedTitle,
      matchedTitle,
      matchedArtist: body?.matchedArtist || 'AYBULLO',
      reason: body?.reason || 'Audio & metadata match',
      uploaderMessage,
      ownerMessage,
      emailedViaSmtp: false,
    };

    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });
        const from = process.env.SMTP_FROM || 'SibaTune <sibatune@gmail.com>';
        const sends: Promise<unknown>[] = [];
        if (body?.uploaderEmail && body.uploaderEmail.includes('@')) {
          sends.push(
            transporter.sendMail({
              from,
              to: body.uploaderEmail,
              subject: 'SibaTune — Upload Rejected (Copyright Match)',
              text: uploaderMessage,
            }),
          );
        }
        const ownerTarget = body?.ownerEmail && body.ownerEmail.includes('@')
          ? body.ownerEmail
          : 'sibatune@gmail.com';
        sends.push(
          transporter.sendMail({
            from,
            to: ownerTarget,
            subject: `SibaTune — Copyright Protected (${matchedTitle})`,
            text: ownerMessage,
          }),
        );
        await Promise.all(sends);
        alertEntry.emailedViaSmtp = true;
      } catch {
        alertEntry.emailedViaSmtp = false;
      }
    }

    try {
      const existing = fs.existsSync(COPYRIGHT_ALERTS_FILE)
        ? (JSON.parse(fs.readFileSync(COPYRIGHT_ALERTS_FILE, 'utf8')) as unknown[])
        : [];
      const next = Array.isArray(existing) ? [alertEntry, ...existing].slice(0, 100) : [alertEntry];
      fs.writeFileSync(COPYRIGHT_ALERTS_FILE, JSON.stringify(next, null, 2));
    } catch {
      // ignore fs error
    }

    res.json({
      ok: true,
      alert: alertEntry,
      uploaderMessage,
      ownerMessage,
    });
  });

  app.get('/api/resolve-audio', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const parsed = isSafeExternalUrl(rawUrl);
    if (!parsed) {
      res.status(400).json({error: 'Invalid or unsupported URL'});
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
          Accept: 'audio/*,text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        },
      });
      clearTimeout(timeout);

      const finalUrl = response.url || parsed.toString();
      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      const driveUrl = extractDriveDownloadUrl(finalUrl);
      if (driveUrl) {
        res.json({kind: 'audio', audioUrl: driveUrl, resolvedUrl: finalUrl, contentType: 'audio/mpeg'});
        return;
      }

      if (
        contentType.startsWith('audio/') ||
        contentType.includes('application/ogg') ||
        contentType.includes('application/octet-stream')
      ) {
        res.json({kind: 'audio', audioUrl: finalUrl, resolvedUrl: finalUrl, contentType});
        return;
      }

      if (contentType.includes('text/html') || contentType.includes('application/xhtml')) {
        const html = await response.text();
        const {audioUrl, title} = extractAudioFromHtml(html, finalUrl);
        if (audioUrl) {
          res.json({kind: 'audio', audioUrl, resolvedUrl: finalUrl, title});
          return;
        }
        res.json({kind: 'webpage', resolvedUrl: finalUrl, title});
        return;
      }

      res.json({kind: 'webpage', resolvedUrl: finalUrl, title: null});
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reach link';
      res.status(502).json({error: message});
    }
  });

  app.get('/api/proxy-audio', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const parsed = isSafeExternalUrl(rawUrl);
    if (!parsed) {
      res.status(400).json({error: 'Invalid audio URL'});
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);
      const upstream = await fetch(parsed.toString(), {
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
        },
      });
      clearTimeout(timeout);

      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 502).json({error: 'Audio stream unavailable'});
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      const contentLength = upstream.headers.get('content-length');
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      if (contentLength) {
        res.setHeader('Content-Length', contentLength);
      }

      const nodeStream = Readable.fromWeb(upstream.body as unknown as import('node:stream/web').ReadableStream);
      nodeStream.pipe(res);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to stream audio';
      res.status(502).json({error: message});
    }
  });

  // Explicitly serve the service worker and web app manifest with correct headers in dev and prod
  const staticRoot =
    process.env.NODE_ENV === 'production'
      ? path.resolve(__dirname, 'dist')
      : path.resolve(__dirname, 'public');

  app.get('/sw.js', (_req, res) => {
    const swPath = path.join(staticRoot, 'sw.js');
    if (!fs.existsSync(swPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(swPath);
  });

  app.get('/manifest.json', (_req, res) => {
    const manifestPath = path.join(staticRoot, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(manifestPath);
  });

  app.get('/manifest.webmanifest', (_req, res) => {
    const manifestPath = path.join(staticRoot, 'manifest.webmanifest');
    if (!fs.existsSync(manifestPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(manifestPath);
  });

  app.get('/robots.txt', (_req, res) => {
    const robotsPath = path.join(staticRoot, 'robots.txt');
    if (!fs.existsSync(robotsPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(robotsPath);
  });

  app.get('/sitemap.xml', (_req, res) => {
    const sitemapPath = path.join(staticRoot, 'sitemap.xml');
    if (!fs.existsSync(sitemapPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(sitemapPath);
  });

  // Never block Digital Asset Links verification for Play Store TWA
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const assetLinksPath = path.join(staticRoot, '.well-known', 'assetlinks.json');
    if (!fs.existsSync(assetLinksPath)) {
      res.status(404).type('application/json').json({error: 'assetlinks.json not configured yet'});
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(assetLinksPath);
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true, hmr: false},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, {dotfiles: 'allow'}));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SibaTune server running at http://localhost:${PORT}`);
  });
}

startServer();
