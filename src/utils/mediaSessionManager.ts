import type {Song} from '../types/music';

let cachedElectricALogo512: string | null = null;
let keepaliveCtx: AudioContext | null = null;
let keepaliveOsc: OscillatorNode | null = null;
let keepaliveGain: GainNode | null = null;

/**
 * Renders the AModule / AYBULLO Blue Electric A Logo onto an offscreen 512x512 PNG canvas
 * so Android Lock Screen & Notification Shade MediaSession always displays crisp 512x512 artwork
 * even offline (Android MediaSession ignores inline SVG data URLs).
 */
export function getElectricALogoPng512(): string {
  if (cachedElectricALogo512) return cachedElectricALogo512;
  if (typeof document === 'undefined') return '/pwa-512x512.png';

  try {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '/pwa-512x512.png';

    const scale = size / 240;

    // Pure black background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);

    // Ambient blue electric radial aura
    const aura = ctx.createRadialGradient(256, 256, 12, 256, 256, 240);
    aura.addColorStop(0, 'rgba(0, 149, 255, 0.45)');
    aura.addColorStop(0.45, 'rgba(0, 81, 184, 0.2)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.scale(scale, scale);

    // Outer lightning arcs
    const drawBolt = (pts: Array<[number, number]>, color: string, width: number) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = '#00D4FF';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    };

    drawBolt([[36, 74], [56, 84], [48, 98], [68, 108]], '#00D4FF', 2.4);
    drawBolt([[52, 34], [66, 56], [58, 64], [76, 80]], '#67E8F9', 2);
    drawBolt([[204, 72], [182, 86], [190, 98], [168, 112]], '#00D4FF', 2.4);
    drawBolt([[188, 38], [174, 58], [182, 66], [164, 84]], '#67E8F9', 2);
    drawBolt([[38, 178], [60, 164], [54, 152], [74, 140]], '#00B8FF', 2.2);
    drawBolt([[202, 178], [180, 162], [186, 150], [164, 138]], '#00B8FF', 2.2);
    drawBolt([[120, 14], [115, 30], [125, 36], [119, 50]], '#7DD3FC', 2.2);

    // Electric blue sparks
    const sparks: Array<[number, number, number, string]> = [
      [44, 52, 2.6, '#A5F3FC'],
      [196, 50, 2.8, '#A5F3FC'],
      [30, 124, 2.4, '#00D4FF'],
      [210, 126, 2.4, '#00D4FF'],
      [58, 196, 2.6, '#67E8F9'],
      [184, 196, 2.6, '#67E8F9'],
      [120, 24, 2.8, '#E0F2FE'],
      [78, 36, 1.8, '#38BDF8'],
      [164, 36, 1.8, '#38BDF8'],
    ];
    for (const [cx, cy, r, fill] of sparks) {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.shadowColor = '#00D4FF';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Bold White "A" Letter with Blue Electric Outer Glow
    ctx.save();
    ctx.shadowColor = '#00D4FF';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(120, 42);
    ctx.lineTo(182, 192);
    ctx.lineTo(152, 192);
    ctx.lineTo(139, 158);
    ctx.lineTo(101, 158);
    ctx.lineTo(88, 192);
    ctx.lineTo(58, 192);
    ctx.closePath();
    // Counter cutout for A crossbar triangle
    ctx.moveTo(109, 134);
    ctx.lineTo(120, 98);
    ctx.lineTo(131, 134);
    ctx.closePath();
    ctx.fill('evenodd');
    ctx.stroke();
    ctx.restore();

    // Blue electric cracks inside the White "A"
    drawBolt([[120, 48], [114, 66], [123, 76], [112, 92]], '#00D4FF', 2.6);
    drawBolt([[104, 108], [92, 126], [100, 135], [84, 158], [90, 170], [74, 188]], '#00D4FF', 2.8);
    drawBolt([[92, 126], [80, 132]], '#67E8F9', 1.8);
    drawBolt([[132, 90], [144, 110], [137, 120], [154, 146], [148, 158], [166, 186]], '#00D4FF', 2.8);
    drawBolt([[144, 110], [156, 116]], '#67E8F9', 1.8);
    drawBolt([[102, 146], [114, 142], [122, 150], [138, 144]], '#00B8FF', 2.4);

    ctx.restore();

    cachedElectricALogo512 = canvas.toDataURL('image/png');
    return cachedElectricALogo512;
  } catch {
    return `${window.location.origin}/pwa-512x512.png`;
  }
}

function detectMimeType(src: string): string | undefined {
  if (src.startsWith('data:')) {
    const match = src.match(/^data:(image\/[a-zA-Z0-9+.-]+);/i);
    return match?.[1]?.toLowerCase() || 'image/png';
  }
  const clean = src.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  return undefined;
}

export function buildMediaArtwork512(coverDataUrl?: string): MediaImage[] {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  if (coverDataUrl && coverDataUrl.trim()) {
    let resolvedSrc = coverDataUrl.trim();
    if (resolvedSrc.startsWith('/')) {
      resolvedSrc = `${origin}${resolvedSrc}`;
    } else if (resolvedSrc.includes('mzstatic.com') && /(100x100bb|300x300bb)/i.test(resolvedSrc)) {
      resolvedSrc = resolvedSrc.replace(/(100x100bb|300x300bb)/gi, '512x512bb');
    }

    const mimeType = detectMimeType(resolvedSrc);
    const entry512: MediaImage = mimeType
      ? {src: resolvedSrc, sizes: '512x512', type: mimeType}
      : {src: resolvedSrc, sizes: '512x512'};

    return [
      entry512,
      {src: resolvedSrc, sizes: '192x192', ...(mimeType ? {type: mimeType} : {})},
    ];
  }

  const electricA512 = getElectricALogoPng512();
  const artwork: MediaImage[] = [
    {src: electricA512, sizes: '512x512', type: 'image/png'},
  ];

  if (origin) {
    artwork.push({src: `${origin}/pwa-512x512.png`, sizes: '512x512', type: 'image/png'});
    artwork.push({src: `${origin}/pwa-192x192.png`, sizes: '192x192', type: 'image/png'});
  }

  return artwork;
}

export function ensurePlaybackAudioSession(): void {
  try {
    const navWithSession = navigator as Navigator & {
      audioSession?: {type: 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record'};
    };
    if (navWithSession.audioSession && navWithSession.audioSession.type !== 'playback') {
      navWithSession.audioSession.type = 'playback';
    }
  } catch {
    // AudioSession API optional on older browsers
  }
}

/**
 * Keeps Android / mobile audio focus alive across track transitions and when screen is locked,
 * using an ultra-silent Web Audio node active only while playback is active.
 */
export function startBackgroundAudioKeepalive(): void {
  ensurePlaybackAudioSession();
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;

    if (!keepaliveCtx) {
      keepaliveCtx = new AudioCtx();
    }
    if (keepaliveCtx.state === 'suspended') {
      keepaliveCtx.resume().catch(() => {});
    }

    if (!keepaliveOsc || !keepaliveGain) {
      keepaliveGain = keepaliveCtx.createGain();
      keepaliveGain.gain.value = 0.00001; // Inaudible keepalive signal
      keepaliveOsc = keepaliveCtx.createOscillator();
      keepaliveOsc.type = 'sine';
      keepaliveOsc.frequency.value = 1;
      keepaliveOsc.connect(keepaliveGain);
      keepaliveGain.connect(keepaliveCtx.destination);
      keepaliveOsc.start();
    }
  } catch {
    // Ignore Web Audio restrictions if unavailable
  }
}

export function stopBackgroundAudioKeepalive(): void {
  try {
    if (keepaliveCtx && keepaliveCtx.state === 'running') {
      keepaliveCtx.suspend().catch(() => {});
    }
  } catch {
    // Ignore
  }
}

export function syncMediaSessionMetadata(song: Song, coverDataUrl?: string): void {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist || 'AYBULLO',
      album: 'AYBULLO',
      artwork: buildMediaArtwork512(coverDataUrl),
    });
  } catch {
    // Ignore partial MediaSession restrictions
  }
}

export function syncMediaSessionPlaybackState(state: MediaSessionPlaybackState): void {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.playbackState = state;
  } catch {
    // Ignore
  }
}

export function syncMediaSessionPosition(audio: HTMLAudioElement | null): void {
  if (!audio || !('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) {
    return;
  }
  const dur = audio.duration;
  const pos = audio.currentTime;
  if (!Number.isFinite(dur) || dur <= 0 || !Number.isFinite(pos)) {
    return;
  }
  try {
    navigator.mediaSession.setPositionState({
      duration: dur,
      playbackRate: audio.playbackRate || 1,
      position: Math.max(0, Math.min(pos, dur)),
    });
  } catch {
    // Ignore invalid transient position state
  }
}
