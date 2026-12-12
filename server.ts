import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {Readable} from 'node:stream';
import {fileURLToPath} from 'node:url';
import type * as WebPushType from 'web-push';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushType;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const VAPID_FILE = path.join(__dirname, '.aybullo-vapid.json');
const SUBS_FILE = path.join(__dirname, '.aybullo-push-subs.json');
const RELEASES_FILE = path.join(__dirname, '.aybullo-releases.json');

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

async function startServer() {
  const app = express();
  app.use(express.json({limit: '4mb'}));

  const vapidKeys = getOrCreateVapidKeys();
  webpush.setVapidDetails('mailto:aybullo@music.local', vapidKeys.publicKey, vapidKeys.privateKey);

  let subscriptions = loadSubscriptions();
  let latestRelease = loadLatestRelease();
  const sseClients = new Set<express.Response>();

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
      title: 'AYBULLO',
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

  app.get('/api/search-online', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQuery || rawQuery.length < 2) {
      res.json({results: []});
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(rawQuery)}&media=music&entity=song&limit=15`;
      const response = await fetch(searchUrl, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.json({results: []});
        return;
      }

      const data = (await response.json()) as {
        results?: Array<{
          trackId?: number;
          trackName?: string;
          artistName?: string;
          collectionName?: string;
          previewUrl?: string;
          artworkUrl100?: string;
          trackViewUrl?: string;
        }>;
      };

      const mapped = (data.results ?? [])
        .filter((item) => Boolean(item.trackName && item.artistName))
        .map((item) => ({
          id: `online-${item.trackId ?? Math.random().toString(36).slice(2, 9)}`,
          title: item.trackName ?? 'Untitled',
          artist: item.artistName ?? 'Unknown Artist',
          album: item.collectionName ?? '',
          link: item.previewUrl || item.trackViewUrl || '',
          externalUrl: item.trackViewUrl || '',
          coverDataUrl: item.artworkUrl100
            ? item.artworkUrl100.replace('100x100bb', '300x300bb')
            : undefined,
        }));

      res.json({results: mapped});
    } catch {
      res.json({results: []});
    }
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

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AYBULLO server running at http://localhost:${PORT}`);
  });
}

startServer();
