import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarClock,
  Check,
  ChevronRight,
  Copy,
  Disc3,
  FileAudio,
  Loader2,
  Mail,
  Music2,
  Pencil,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState, type ChangeEvent} from 'react';
import {OWNER_EMAIL, SUPPORT_EMAIL} from '../data/socialSeed';
import type {MediaContentType, SocialProfile, Song, SyncedLyricLine} from '../types/music';
import {
  checkGlobalCopyrightMatch,
  computeAudioFingerprint,
  parseAudioFileMetadata,
} from '../utils/audioFingerprint';
import {saveAudioOffline} from '../utils/offlineStorage';
import {buildReleasedShareText, buildReleasedShareUrl, formatReleaseDateWords} from '../utils/releaseUtils';
import {
  publishUploadedSongToFirestore,
  submitReportToFirestore,
} from '../utils/socialService';
import {CoverArtwork} from './CoverArtwork';
import {PremiumALogo} from './PremiumALogo';

const MAX_AUDIO_BYTES = 250 * 1024 * 1024;
const ACCEPTED_AUDIO_ACCEPT =
  '.mp3,.flac,.wav,.aiff,.aif,.ogg,.m4a,audio/mpeg,audio/flac,audio/wav,audio/aiff,audio/ogg,audio/mp4';

const GENRE_CHIPS = [
  'Amapiano',
  'Afro House',
  'Gqom',
  'Hip Hop',
  'Afrobeats',
  'RnB',
  'Gospel',
  'Soulful',
  'Other',
] as const;

const MOOD_CHIPS = [
  'Turn Up',
  'Late Night',
  'Emotional',
  'Street',
  'Spiritual',
  'Chill',
] as const;

const CONFETTI_PIECES = [
  {left: '8%', delay: '0s', color: '#FFD700'},
  {left: '16%', delay: '0.35s', color: '#FFD700'},
  {left: '24%', delay: '0.15s', color: '#FFB800'},
  {left: '34%', delay: '0.55s', color: '#FFF4B8'},
  {left: '44%', delay: '0.22s', color: '#FFD700'},
  {left: '54%', delay: '0.45s', color: '#FFD700'},
  {left: '64%', delay: '0.1s', color: '#FFB800'},
  {left: '74%', delay: '0.6s', color: '#FFD700'},
  {left: '84%', delay: '0.28s', color: '#FFF4B8'},
  {left: '92%', delay: '0.42s', color: '#FFD700'},
];

type UploadStep = 1 | 2 | 3 | 4 | 5;
type UploadType = 'single' | 'album';

interface TrackDraft {
  localId: string;
  file: File;
  title: string;
  artist: string;
  featuredArtists: string;
  producers: string;
  album: string;
  genre: string;
  moods: string[];
  mediaType: MediaContentType;
  releaseMode: 'now' | 'schedule';
  releaseDate: string;
  releaseTime: string;
  publisher: string;
  isExplicit: boolean;
  description: string;
  isrc: string;
  upc: string;
  recordLabel: string;
  locationTag: string;
  durationSec: number;
  lyrics: string;
  syncedLyrics: SyncedLyricLine[];
  language: string;
  coverDataUrl?: string;
  audioUrl?: string;
  fingerprint?: string;
  uploadedBytes: number;
  totalBytes: number;
  progress: number;
  status: 'scanning' | 'uploading' | 'done' | 'rejected' | 'error';
  errorText?: string;
  copyrightNotice?: {
    matchedTitle: string;
    matchedArtist: string;
    uploaderMessage: string;
    ownerMessage: string;
  };
}

interface UploadViewProps {
  isOpen: boolean;
  initialMediaType?: MediaContentType;
  existingSongs: Song[];
  currentProfile: SocialProfile | null;
  currentUserEmail?: string | null;
  onRequireLogin: (reason: string) => void;
  onSongPublished: (song: Song) => void;
  onOpenBoost?: (song: Song) => void;
  onClose: () => void;
}

function formatMB(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) return '0.1';
  return mb.toFixed(1);
}

function resolveDefaultArtistLabel(
  currentProfile: SocialProfile | null,
  currentUserEmail?: string | null,
): string {
  if (
    currentUserEmail?.trim().toLowerCase() === OWNER_EMAIL.toLowerCase() ||
    currentProfile?.isOwner
  ) {
    return '@aybullo';
  }
  if (currentProfile?.username?.trim()) {
    const handle = currentProfile.username.trim().replace(/^@+/, '');
    return `@${handle}`;
  }
  if (currentProfile?.displayName?.trim()) {
    return currentProfile.displayName.trim();
  }
  return '';
}

async function resizeCoverImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const size = 1080;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        // Adaptive quality keeps crisp 1080x1080 art safely inside Firestore's 200KB field limit
        let quality = 0.88;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 192000 && quality > 0.56) {
          quality -= 0.08;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 195000) {
          const fallbackCanvas = document.createElement('canvas');
          fallbackCanvas.width = 768;
          fallbackCanvas.height = 768;
          const fCtx = fallbackCanvas.getContext('2d');
          if (fCtx) {
            fCtx.imageSmoothingEnabled = true;
            fCtx.imageSmoothingQuality = 'high';
            fCtx.drawImage(canvas, 0, 0, 768, 768);
            dataUrl = fallbackCanvas.toDataURL('image/jpeg', 0.82);
          }
        }
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Invalid cover image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read cover image'));
    reader.readAsDataURL(file);
  });
}

function uploadAudioWithProgress(
  file: File,
  onProgress: (pct: number, loadedBytes: number) => void,
): Promise<{audioUrl: string; sizeBytes: number}> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/uploads/audio?filename=${encodeURIComponent(file.name)}`);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(98, Math.max(4, Math.round((ev.loaded / ev.total) * 98)));
        onProgress(pct, ev.loaded);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as {
            ok?: boolean;
            audioUrl?: string;
            sizeBytes?: number;
            error?: string;
          };
          if (parsed.ok && parsed.audioUrl) {
            resolve({audioUrl: parsed.audioUrl, sizeBytes: parsed.sizeBytes || file.size});
            return;
          }
          reject(new Error(parsed.error || 'Upload server rejected file'));
        } catch {
          reject(new Error('Invalid response from upload server'));
        }
      } else {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading audio.'));
    xhr.send(file);
  });
}

export function UploadView({
  isOpen,
  initialMediaType = 'music',
  existingSongs,
  currentProfile,
  currentUserEmail,
  onRequireLogin,
  onSongPublished,
  onOpenBoost,
  onClose,
}: UploadViewProps) {
  const [step, setStep] = useState<UploadStep>(1);
  const [uploadType, setUploadType] = useState<UploadType>('single');
  const [mediaType, setMediaType] = useState<MediaContentType>(initialMediaType);
  const [tracks, setTracks] = useState<TrackDraft[]>([]);
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const [sharedCover, setSharedCover] = useState<string | undefined>(undefined);
  const [showLyricsPanel, setShowLyricsPanel] = useState(false);
  const [showAdditionalMeta, setShowAdditionalMeta] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedSongs, setPublishedSongs] = useState<Song[]>([]);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'boosted'>('idle');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMediaType(initialMediaType);
  }, [initialMediaType]);

  // Reset wizard cleanly every time it closes/reopens
  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setUploadType('single');
    setTracks([]);
    setActiveTrackIdx(0);
    setReplaceTargetId(null);
    setSharedCover(undefined);
    setShowLyricsPanel(false);
    setShowAdditionalMeta(false);
    setPublishing(false);
    setPublishError(null);
    setPublishedSongs([]);
    setCopyStatus('idle');
    setFocusedField(null);
  }, [isOpen]);

  const activeTrack = tracks[activeTrackIdx] ?? tracks[0] ?? null;

  const isStep3Valid = useMemo(() => {
    if (tracks.length === 0) return false;
    return tracks.every(
      (t) =>
        t.artist.trim().length > 0 &&
        t.title.trim().length > 0 &&
        t.genre.trim().length > 0,
    );
  }, [tracks]);

  if (!isOpen) return null;

  const updateTrack = (localId: string, patch: Partial<TrackDraft>) => {
    setTracks((prev) => prev.map((t) => (t.localId === localId ? {...t, ...patch} : t)));
  };

  const updateAllTracksShared = (patch: Partial<TrackDraft>) => {
    setTracks((prev) => prev.map((t) => ({...t, ...patch})));
  };

  const runUploadForDraft = async (draft: TrackDraft) => {
    if (draft.file.size > MAX_AUDIO_BYTES) {
      updateTrack(draft.localId, {
        status: 'error',
        progress: 0,
        errorText: `File is ${formatMB(draft.file.size)}MB. Max limit is 250MB per track.`,
      });
      return;
    }

    updateTrack(draft.localId, {
      status: 'scanning',
      progress: 6,
      uploadedBytes: 0,
      errorText: undefined,
      copyrightNotice: undefined,
    });

    try {
      const fingerprint = await computeAudioFingerprint(draft.file);
      const cpCheck = checkGlobalCopyrightMatch(
        {
          title: draft.title.trim() || draft.file.name,
          artist: draft.artist.trim() || currentProfile?.displayName || 'AYBULLO',
          fingerprint,
        },
        existingSongs,
      );

      if (cpCheck.matched && cpCheck.matchedSong) {
        const matchedSong = cpCheck.matchedSong;
        let uploaderMessage =
          "Your upload was rejected because this song matches an existing track on SibaTune. Uploading someone else's music is not allowed. Contact: sibatune@gmail.com - © 2027 SibaTune. All Rights Reserved.";
        let ownerMessage = `Someone tried to upload a song matching your song ${matchedSong.title}. We rejected it to protect your copyright.`;

        try {
          const cpResp = await fetch('/api/copyright/notify', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              uploaderEmail: currentUserEmail || '',
              uploaderName: currentProfile?.displayName || 'Uploader',
              ownerEmail: matchedSong.uploaderEmail || OWNER_EMAIL,
              ownerName: matchedSong.artist,
              attemptedTitle: draft.title,
              matchedTitle: matchedSong.title,
              matchedArtist: matchedSong.artist,
              reason: cpCheck.reason,
            }),
          });
          if (cpResp.ok) {
            const cpJson = (await cpResp.json()) as {
              uploaderMessage?: string;
              ownerMessage?: string;
            };
            if (cpJson.uploaderMessage) uploaderMessage = cpJson.uploaderMessage;
            if (cpJson.ownerMessage) ownerMessage = cpJson.ownerMessage;
          }
        } catch {
          // still enforce local rejection
        }

        void submitReportToFirestore({
          kind: 'copyright_alert',
          targetId: matchedSong.id,
          reason: `${ownerMessage} (Attempted by ${currentProfile?.displayName || 'Fan'})`,
        }).catch(() => {});

        updateTrack(draft.localId, {
          status: 'rejected',
          progress: 0,
          uploadedBytes: 0,
          fingerprint,
          errorText: 'Upload Rejected — This track matches an existing song on SibaTune.',
          copyrightNotice: {
            matchedTitle: matchedSong.title,
            matchedArtist: matchedSong.artist,
            uploaderMessage,
            ownerMessage,
          },
        });
        return;
      }

      updateTrack(draft.localId, {
        status: 'uploading',
        progress: 12,
        fingerprint,
      });

      const uploaded = await uploadAudioWithProgress(draft.file, (pct, loadedBytes) => {
        updateTrack(draft.localId, {
          status: 'uploading',
          progress: pct,
          uploadedBytes: loadedBytes,
        });
      });

      updateTrack(draft.localId, {
        status: 'done',
        progress: 100,
        uploadedBytes: draft.file.size,
        audioUrl: uploaded.audioUrl,
        fingerprint,
      });
    } catch (err) {
      updateTrack(draft.localId, {
        status: 'error',
        progress: 0,
        errorText: err instanceof Error ? err.message : 'Upload failed. Tap Retry.',
      });
    }
  };

  const buildDraftFromFile = async (file: File, previous?: TrackDraft): Promise<TrackDraft> => {
    const meta = await parseAudioFileMetadata(file);
    const defaultArtist = resolveDefaultArtistLabel(currentProfile, currentUserEmail);
    const todayDate = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);

    return {
      localId: previous?.localId || `trk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      file,
      title: previous?.title || meta.title,
      artist:
        previous?.artist ||
        (meta.artist && meta.artist !== 'AYBULLO' ? meta.artist : defaultArtist),
      featuredArtists: previous?.featuredArtists || '',
      producers: previous?.producers || '',
      album: previous?.album || meta.album || '',
      genre: previous?.genre || 'Amapiano',
      moods: previous?.moods || [],
      mediaType: previous?.mediaType || mediaType,
      releaseMode: previous?.releaseMode || 'now',
      releaseDate: previous?.releaseDate || todayDate,
      releaseTime: previous?.releaseTime || nowTime,
      publisher: previous?.publisher || '© / SibaTune',
      isExplicit: previous?.isExplicit || false,
      description: previous?.description || '',
      isrc: previous?.isrc || '',
      upc: previous?.upc || '',
      recordLabel: previous?.recordLabel || '',
      locationTag: previous?.locationTag || '',
      durationSec: meta.durationSec,
      lyrics: previous?.lyrics || '',
      syncedLyrics: previous?.syncedLyrics || [],
      language: previous?.language || 'English',
      coverDataUrl: previous?.coverDataUrl || sharedCover,
      uploadedBytes: 0,
      totalBytes: file.size,
      progress: 0,
      status: 'scanning',
    };
  };

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    const chosen = uploadType === 'single' ? [files[0]] : files;
    const created: TrackDraft[] = [];
    for (const f of chosen) {
      created.push(await buildDraftFromFile(f));
    }

    if (uploadType === 'single') {
      setTracks(created);
      setActiveTrackIdx(0);
    } else {
      setTracks((prev) => [...prev, ...created]);
    }

    for (const draft of created) {
      void runUploadForDraft(draft);
    }
  };

  const handleReplaceTrackFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !replaceTargetId) return;

    const existing = tracks.find((t) => t.localId === replaceTargetId);
    const updatedDraft = await buildDraftFromFile(file, existing);
    setTracks((prev) => prev.map((t) => (t.localId === replaceTargetId ? updatedDraft : t)));
    setReplaceTargetId(null);
    void runUploadForDraft(updatedDraft);
  };

  const handleCoverSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeCoverImage(file);
      setSharedCover(dataUrl);
      updateAllTracksShared({coverDataUrl: dataUrl});
    } catch {
      // ignore invalid image
    }
  };

  const handleAutoSyncLyrics = async (draft: TrackDraft) => {
    if (!draft.lyrics.trim()) return;
    setSyncingId(draft.localId);
    try {
      const resp = await fetch('/api/lyrics/auto-sync', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: draft.title,
          artist: draft.artist,
          lyrics: draft.lyrics,
          durationSec: draft.durationSec || 195,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          language?: string;
          syncedLyrics?: SyncedLyricLine[];
        };
        updateTrack(draft.localId, {
          syncedLyrics: Array.isArray(data.syncedLyrics) ? data.syncedLyrics : [],
          language: data.language || 'English',
        });
      }
    } catch {
      // keep existing lyrics cleanly
    } finally {
      setSyncingId(null);
    }
  };

  const handleContinueFromStep1 = () => {
    if (!currentProfile) {
      onRequireLogin('Please login with Google or Email before uploading music.');
      return;
    }
    setStep(2);
  };

  const handlePublishFinal = async () => {
    if (!currentProfile) {
      onRequireLogin('Please login with Google or Email before publishing your track.');
      return;
    }
    if (tracks.length === 0 || tracks.some((t) => t.status !== 'done' || !t.audioUrl)) {
      setPublishError('Please make sure audio upload finished before publishing.');
      return;
    }

    setPublishing(true);
    setPublishError(null);

    try {
      const results: Song[] = [];

      for (const draft of tracks) {
        let syncedLyrics = draft.syncedLyrics;
        let language = draft.language || 'English';

        if (draft.lyrics.trim() && syncedLyrics.length === 0) {
          try {
            const syncResp = await fetch('/api/lyrics/auto-sync', {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({
                title: draft.title,
                artist: draft.artist,
                lyrics: draft.lyrics,
                durationSec: draft.durationSec || 195,
              }),
            });
            if (syncResp.ok) {
              const syncData = (await syncResp.json()) as {
                language?: string;
                syncedLyrics?: SyncedLyricLine[];
              };
              syncedLyrics = syncData.syncedLyrics || [];
              language = syncData.language || language;
            }
          } catch {
            // proceed with plain lyrics
          }
        }

        const songId = `upl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const isScheduled = draft.releaseMode === 'schedule' && Boolean(draft.releaseDate);
        const dateTimeStr = `${draft.releaseDate}T${draft.releaseTime || '12:00'}`;
        const parsedMs = isScheduled ? new Date(dateTimeStr).getTime() : undefined;
        const validReleaseAtMs =
          typeof parsedMs === 'number' && Number.isFinite(parsedMs) && parsedMs > Date.now()
            ? parsedMs
            : undefined;
        const formattedReleaseDate = isScheduled
          ? `${draft.releaseDate} ${draft.releaseTime || '12:00'}`
          : draft.releaseDate || new Date().toISOString().slice(0, 10);

        const newSong: Song = {
          id: songId,
          title: draft.title.trim() || draft.file.name.replace(/\.[^/.]+$/, ''),
          artist: draft.artist.trim() || currentProfile.displayName || '@aybullo',
          featuredArtists: draft.featuredArtists.trim() || undefined,
          producers: draft.producers.trim() || undefined,
          moods: draft.moods.length > 0 ? draft.moods : undefined,
          isExplicit: draft.isExplicit,
          description: draft.description.trim() || undefined,
          isrc: draft.isrc.trim() || undefined,
          upc: draft.upc.trim() || undefined,
          recordLabel: draft.recordLabel.trim() || undefined,
          locationTag: draft.locationTag.trim() || undefined,
          link: draft.audioUrl!,
          pinned: false,
          coverDataUrl: draft.coverDataUrl || sharedCover,
          lyrics: draft.lyrics.trim(),
          syncedLyrics,
          language,
          genre: draft.genre || 'Amapiano',
          mediaType: draft.mediaType || mediaType,
          album:
            draft.album.trim() ||
            (uploadType === 'single' ? 'Single' : draft.title.trim()),
          releaseDate: formattedReleaseDate,
          releaseAtMs: validReleaseAtMs,
          publisher: draft.publisher.trim() || '© / SibaTune',
          durationSec: draft.durationSec || undefined,
          audioFingerprint: draft.fingerprint,
          isUploaded: true,
          uploaderUid: currentProfile.uid,
          uploaderEmail: currentUserEmail || undefined,
          addedAt: Date.now(),
          kind: 'song',
        };

        await saveAudioOffline(newSong.id, draft.file, draft.file.name).catch(() => {});
        await fetch('/api/uploaded-songs', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(newSong),
        }).catch(() => {});
        await publishUploadedSongToFirestore(newSong).catch(() => {});

        onSongPublished(newSong);
        results.push(newSong);
      }

      setPublishedSongs(results);
      setStep(5);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Failed to publish upload.');
    } finally {
      setPublishing(false);
    }
  };

  const primaryPublished = publishedSongs[0] ?? null;
  const heroShareText = primaryPublished
    ? buildReleasedShareText({title: primaryPublished.title, artist: primaryPublished.artist})
    : activeTrack
      ? buildReleasedShareText({title: activeTrack.title, artist: activeTrack.artist})
      : '';
  const heroShareUrl = primaryPublished
    ? buildReleasedShareUrl({title: primaryPublished.title})
    : activeTrack
      ? buildReleasedShareUrl({title: activeTrack.title})
      : '';

  const handleCopyShareLink = async () => {
    if (!heroShareText) return;
    try {
      await navigator.clipboard.writeText(heroShareText);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 2600);
    } catch {
      setCopyStatus('copied');
    }
  };

  const handleNativeOrWhatsAppShare = async () => {
    if (!heroShareText) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: primaryPublished
            ? `${primaryPublished.title} — SibaTune`
            : 'SibaTune',
          text: heroShareText,
          url: heroShareUrl,
        });
        return;
      } catch {
        // fallback cleanly to WhatsApp / Clipboard below
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(heroShareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleBoostTrack = async () => {
    if (onOpenBoost && primaryPublished) {
      onOpenBoost(primaryPublished);
      return;
    }
    await handleCopyShareLink();
    setCopyStatus('boosted');
    window.setTimeout(() => setCopyStatus('idle'), 3000);
    await handleNativeOrWhatsAppShare();
  };

  const allTracksUploaded = tracks.length > 0 && tracks.every((t) => t.status === 'done');
  const stepPct = step * 20;

  // Helpers for field glass styling
  const fieldClass = (key: string, value: string | undefined) => {
    const active = focusedField === key || Boolean(value && value.trim().length > 0);
    return `min-h-[46px] w-full rounded-[14px] border bg-[#141414] px-3.5 text-sm text-white placeholder-white/35 transition focus:outline-none ${
      active
        ? 'border-[#FFD700] shadow-[0_0_12px_rgba(255,215,0,0.18)]'
        : 'border-white/15'
    }`;
  };

  const primarySongButtonStyle = {
    background: 'linear-gradient(135deg, #FFD700 0%, #FFB800 100%)',
    boxShadow: '0 0 22px rgba(255,215,0, 0.45), 0 6px 20px rgba(255, 215, 0, 0.28)',
  };

  // Circle SVG math for Step 2 progress ring
  const ringRadius = 66;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringPct = activeTrack ? Math.max(0, Math.min(100, activeTrack.progress)) : 0;
  const ringDashOffset = ringCircumference * (1 - ringPct / 100);
  const isRingDone = activeTrack?.status === 'done';

  // Step 4 exact 6-row metadata values
  const previewTrack = activeTrack;
  const step4ReleaseDate = previewTrack
    ? formatReleaseDateWords({
        releaseDate: previewTrack.releaseDate,
      })
    : formatReleaseDateWords({});
  const step4Album = previewTrack
    ? previewTrack.album.trim() || (uploadType === 'single' ? 'Single' : previewTrack.title)
    : 'Single';
  const step4Artist = previewTrack
    ? previewTrack.featuredArtists.trim()
      ? `${previewTrack.artist.trim()} feat. ${previewTrack.featuredArtists.trim()}`
      : previewTrack.artist.trim() || currentProfile?.displayName || 'Artist'
    : currentProfile?.displayName || 'Artist';
  const step4Producer = previewTrack
    ? previewTrack.producers.trim() ||
      previewTrack.artist.trim() ||
      currentProfile?.displayName ||
      'Artist'
    : currentProfile?.displayName || 'Artist';
  const step4Genre = previewTrack
    ? previewTrack.moods.length > 0
      ? `${previewTrack.genre} · ${previewTrack.moods.join(', ')}`
      : previewTrack.genre
    : 'Amapiano';
  const step4Publisher = previewTrack?.publisher.trim() || '© / SibaTune';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/95 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="SibaTune 5-Step Upload Studio"
    >
      <div
        className="relative flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[26px] border border-[#FFD700]/45 bg-black text-white shadow-[0_0_40px_rgba(255,215,0,0.2)] sm:rounded-[24px]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at top center, rgba(255,215,0,0.18) 0%, rgba(255,215,0,0.06) 36%, rgba(0,0,0,0) 68%)',
        }}
      >
        {/* TOP GOLD PROGRESS BAR + STEP INDICATOR */}
        <div className="px-5 pt-4 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {step > 1 && step < 5 ? (
                <button
                  type="button"
                  onClick={() => setStep((prev) => Math.max(1, prev - 1) as UploadStep)}
                  aria-label="Previous step"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#141414] text-white transition hover:border-[#FFD700] hover:text-[#FFD700]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD700]/40 bg-[#141414] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#FFD700]">
                  STEP {step}/5
                </span>
              )}
              {step > 1 && step < 5 && (
                <span className="text-xs font-extrabold tracking-wider text-[#FFD700]">
                  Step {step}/5
                </span>
              )}
            </div>

            {step === 5 ? (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] rounded-full px-5 text-xs font-extrabold text-black transition active:scale-95"
                style={primarySongButtonStyle}
              >
                Done
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close upload studio"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#141414] text-white/80 transition hover:border-[#FFD700] hover:text-[#FFD700]"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Thin Glowing Gold Progress Bar */}
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${stepPct}%`,
                background: 'linear-gradient(90deg, #FFD700 0%, #FFB800 100%)',
                boxShadow: '0 0 12px rgba(255, 215, 0, 0.85)',
              }}
            />
          </div>
        </div>

        {/* Hidden Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple={uploadType === 'album'}
          accept={ACCEPTED_AUDIO_ACCEPT}
          onChange={handleFilesSelected}
          className="sr-only"
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept={ACCEPTED_AUDIO_ACCEPT}
          onChange={handleReplaceTrackFile}
          className="sr-only"
        />
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          onChange={handleCoverSelected}
          className="sr-only"
        />

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto px-5 pb-6">
          {/* ======================= STEP 1: SELECT UPLOAD TYPE ======================= */}
          {step === 1 && (
            <div className="flex flex-col items-center pt-2 text-center">
              <PremiumALogo size={62} showWordmark className="mb-4" />

              {/* Pulsing Gold Up-Arrow Circle */}
              <div
                className="flex h-20 w-20 items-center justify-center rounded-full animate-pulse"
                style={{
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFB800 100%)',
                  boxShadow:
                    '0 0 28px rgba(255, 215, 0, 0.55), 0 0 42px rgba(255,215,0, 0.25)',
                }}
              >
                <ArrowUp className="h-9 w-9 text-black" strokeWidth={2.8} />
              </div>

              <h2 className="mt-5 text-[24px] font-black leading-tight text-white">
                What are you dropping today?
              </h2>
              <p className="mt-1.5 text-xs font-medium text-white/75">
                Unlimited storage.{' '}
                <span className="font-black text-[#FFD700] drop-shadow-[0_0_10px_rgba(255,215,0,0.75)]">
                  FOR FREE
                </span>
                .
              </p>

              {/* Optional Format Pills (Music / Podcast / Audiobook) */}
              <div className="mt-4 flex items-center gap-2">
                {(['music', 'podcast', 'audiobook'] as MediaContentType[]).map((mt) => {
                  const active = mediaType === mt;
                  return (
                    <button
                      key={mt}
                      type="button"
                      onClick={() => setMediaType(mt)}
                      className={`min-h-[32px] rounded-full px-3.5 text-[11px] font-bold capitalize transition ${
                        active
                          ? 'border border-[#FFD700] bg-[#FFD700]/15 text-[#FFD700]'
                          : 'border border-white/10 bg-[#141414] text-white/60 hover:text-white'
                      }`}
                    >
                      {mt}
                    </button>
                  );
                })}
              </div>

              {/* 2 Glass Cards: Song - Single & Album / EP */}
              <div className="mt-5 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'single' as const,
                      emoji: '🎵',
                      title: 'Song - Single',
                      subtitle: 'Drop a single MP3, FLAC, WAV, AIFF, OGG or M4A',
                      Icon: Music2,
                    },
                    {
                      id: 'album' as const,
                      emoji: '💿',
                      title: 'Album / EP',
                      subtitle: 'Upload multiple tracks together with shared cover',
                      Icon: Disc3,
                    },
                  ] as const
                ).map((card) => {
                  const selected = uploadType === card.id;
                  const Icon = card.Icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setUploadType(card.id)}
                      className={`relative flex flex-col items-start rounded-[20px] border p-4 text-left transition ${
                        selected
                          ? 'border-[#FFD700] bg-[#141414] shadow-[0_0_24px_rgba(255,215,0,0.28)]'
                          : 'border-white/15 bg-[#141414]/80 hover:border-[#FFD700]/45'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                            selected ? 'bg-[#FFD700] text-black' : 'bg-black text-[#FFD700]'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        {selected && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFD700] text-black">
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <p className="mt-3 text-base font-extrabold text-white">
                        {card.emoji} {card.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-white/60">
                        {card.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Copyright Shield Row */}
              <div className="mt-5 flex w-full items-center justify-center gap-2 rounded-[16px] border border-[#FFD700]/30 bg-[#141414] px-4 py-3 text-xs font-semibold text-white/85">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#FFD700]" />
                <span>Protected by SibaTune - Your music is safe</span>
              </div>

              {!currentProfile && (
                <p className="mt-3 text-xs font-semibold text-[#FFD700]">
                  Sign in with Google or Email when prompted to publish globally.
                </p>
              )}
            </div>
          )}

          {/* ======================= STEP 2: UPLOADING ======================= */}
          {step === 2 && (
            <div className="space-y-4 pt-2">
              {tracks.length === 0 ? (
                <div className="flex flex-col items-center rounded-[20px] border border-[#FFD700]/45 bg-[#141414] px-5 py-9 text-center shadow-lg">
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-full"
                    style={{
                      background: 'linear-gradient(135deg, #FFD700 0%, #FFB800 100%)',
                      boxShadow: '0 0 22px rgba(255,215,0,0.4)',
                    }}
                  >
                    <FileAudio className="h-8 w-8 text-black" />
                  </div>
                  <h3 className="mt-4 text-xl font-black text-white">
                    {uploadType === 'album'
                      ? 'Select Album / EP Audio Files'
                      : 'Select Your Audio Track'}
                  </h3>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-white/65">
                    Supports MP3, FLAC, WAV, AIFF, OGG, M4A · Up to 250MB per track · Instant
                    SibaTune protection check
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-5 min-h-[46px] rounded-full px-7 text-sm font-black text-black transition active:scale-95"
                    style={primarySongButtonStyle}
                  >
                    {uploadType === 'album' ? 'Choose Audio Files' : 'Choose Audio File'}
                  </button>
                </div>
              ) : (
                <>
                  {/* Main Live Progress Card */}
                  {activeTrack && (
                    <div className="rounded-[20px] border border-[#FFD700]/45 bg-[#141414] p-5 text-center shadow-xl">
                      <div className="flex items-center justify-between gap-2 text-left">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold text-white">
                            {activeTrack.file.name}
                          </p>
                          <p className="mt-0.5 font-mono-tabular text-xs text-white/60">
                            {formatMB(activeTrack.uploadedBytes)}MB of{' '}
                            {formatMB(activeTrack.totalBytes)}MB
                          </p>
                        </div>
                        <span
                          className={`font-mono-tabular text-2xl font-black ${
                            isRingDone ? 'text-[#22C55E]' : 'text-[#FFD700]'
                          }`}
                        >
                          {ringPct}%
                        </span>
                      </div>

                      {/* Gold -> Green SVG Circular Progress Ring */}
                      <div className="relative mx-auto my-5 flex h-[164px] w-[164px] items-center justify-center">
                        <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
                          <circle
                            cx="80"
                            cy="80"
                            r={ringRadius}
                            fill="none"
                            stroke="rgba(255,255,255,0.1)"
                            strokeWidth="10"
                          />
                          <circle
                            cx="80"
                            cy="80"
                            r={ringRadius}
                            fill="none"
                            stroke={
                              activeTrack.status === 'rejected' || activeTrack.status === 'error'
                                ? '#FF2E4D'
                                : isRingDone
                                  ? '#22C55E'
                                  : '#FFD700'
                            }
                            strokeWidth="10"
                            strokeLinecap="round"
                            strokeDasharray={ringCircumference}
                            strokeDashoffset={ringDashOffset}
                            style={{
                              transition: 'stroke-dashoffset 180ms ease, stroke 250ms ease',
                              filter: isRingDone
                                ? 'drop-shadow(0 0 10px rgba(34,197,94,0.7))'
                                : 'drop-shadow(0 0 12px rgba(255,215,0,0.75))',
                            }}
                          />
                        </svg>

                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          {isRingDone ? (
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#22C55E]/20 text-[#22C55E] ring-2 ring-[#22C55E]">
                              <Check className="h-8 w-8" strokeWidth={3} />
                            </div>
                          ) : activeTrack.status === 'rejected' ||
                            activeTrack.status === 'error' ? (
                            <AlertTriangle className="h-10 w-10 text-[#FF2E4D]" />
                          ) : (
                            <span className="font-mono-tabular text-3xl font-black text-[#FFD700]">
                              {ringPct}%
                            </span>
                          )}
                        </div>
                      </div>

                      {isRingDone ? (
                        <div className="flex items-center justify-center gap-2.5">
                          <span className="text-sm font-extrabold text-[#22C55E]">
                            Done! Ready to shine ✨
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setReplaceTargetId(activeTrack.localId);
                              replaceInputRef.current?.click();
                            }}
                            aria-label="Edit or replace audio file"
                            title="Replace audio file"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#FFD700]/45 bg-black text-[#FFD700] transition hover:bg-[#FFD700] hover:text-black"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : activeTrack.status === 'scanning' ? (
                        <p className="text-sm font-bold text-[#FFD700]">
                          Checking SibaTune protection... 🛡️
                        </p>
                      ) : activeTrack.status === 'uploading' ? (
                        <p className="text-sm font-bold text-[#FFD700]">
                          Uploading your fire... 🔥
                        </p>
                      ) : null}
                    </div>
                  )}

                  {/* Copyright Rejection Notice */}
                  {activeTrack?.status === 'rejected' && activeTrack.copyrightNotice && (
                    <div className="space-y-2.5 rounded-[20px] border border-[#FF2E4D]/70 bg-[#1A080C] p-4 text-xs">
                      <p className="flex items-center gap-2 font-extrabold text-[#FF7A8F]">
                        <ShieldAlert className="h-4 w-4 shrink-0" />
                        <span>{activeTrack.errorText}</span>
                      </p>
                      <div className="rounded-xl border border-white/10 bg-black/60 p-3 text-white/85">
                        <p className="font-bold text-[#FFD700]">
                          Uploader Notice ({currentUserEmail || SUPPORT_EMAIL}):
                        </p>
                        <p className="mt-1 leading-relaxed">
                          {activeTrack.copyrightNotice.uploaderMessage}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#FFD700]/35 bg-[#141006] p-3 text-white/85">
                        <p className="inline-flex items-center gap-1.5 font-bold text-[#FFD700]">
                          <Mail className="h-3.5 w-3.5" />
                          <span>Owner Alert ({activeTrack.copyrightNotice.matchedArtist}):</span>
                        </p>
                        <p className="mt-1 leading-relaxed">
                          {activeTrack.copyrightNotice.ownerMessage}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReplaceTargetId(activeTrack.localId);
                          replaceInputRef.current?.click();
                        }}
                        className="min-h-[40px] w-full rounded-full font-extrabold text-black"
                        style={primarySongButtonStyle}
                      >
                        Choose Original Audio File
                      </button>
                    </div>
                  )}

                  {/* Upload Error + Retry */}
                  {activeTrack?.status === 'error' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#FF2E4D]/60 bg-[#141414] p-3.5 text-xs">
                      <span className="font-semibold text-[#FF7A8F]">
                        {activeTrack.errorText || 'Upload failed.'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void runUploadForDraft(activeTrack)}
                          className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-extrabold text-black"
                          style={primarySongButtonStyle}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Retry</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReplaceTargetId(activeTrack.localId);
                            replaceInputRef.current?.click();
                          }}
                          className="rounded-full border border-white/20 px-3 py-1.5 font-bold text-white"
                        >
                          Change File
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Multi-track List when Album / EP */}
                  {uploadType === 'album' && (
                    <div className="space-y-2 rounded-[20px] border border-white/10 bg-[#141414] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#FFD700]">
                          Album Tracks ({tracks.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs font-extrabold text-[#FFD700] hover:underline"
                        >
                          + Add More Tracks
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {tracks.map((tr, idx) => (
                          <div
                            key={tr.localId}
                            onClick={() => setActiveTrackIdx(idx)}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                              idx === activeTrackIdx
                                ? 'border-[#FFD700] bg-black'
                                : 'border-white/10 bg-black/50'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold text-white">
                                {idx + 1}. {tr.file.name}
                              </p>
                              <p className="text-[10px] text-white/55">
                                {formatMB(tr.totalBytes)}MB ·{' '}
                                {tr.status === 'done'
                                  ? 'Uploaded ✓'
                                  : tr.status === 'rejected'
                                    ? 'Rejected'
                                    : tr.status === 'error'
                                      ? 'Error'
                                      : `${tr.progress}%`}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setTracks((prev) => prev.filter((p) => p.localId !== tr.localId));
                                setActiveTrackIdx(0);
                              }}
                              aria-label="Remove track"
                              className="p-1 text-white/45 hover:text-white"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ======================= STEP 3: SONG DETAILS ======================= */}
          {step === 3 && activeTrack && (
            <div className="space-y-4 pt-2">
              {/* Track Tabs for Album/EP */}
              {tracks.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {tracks.map((tr, idx) => (
                    <button
                      key={tr.localId}
                      type="button"
                      onClick={() => setActiveTrackIdx(idx)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                        idx === activeTrackIdx
                          ? 'bg-[#FFD700] text-black'
                          : 'border border-white/15 bg-[#141414] text-white/75'
                      }`}
                    >
                      Track {idx + 1}: {tr.title || tr.file.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Artwork 120x120 Sharp Preview — defaults to SibaTune Feather Logo */}
              <div className="flex items-center gap-4 rounded-[20px] border border-[#FFD700]/35 bg-[#141414] p-4">
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="relative flex h-[120px] w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-[16px] border border-[#FFD700]/55 bg-black transition hover:border-[#FFD700]"
                >
                  <CoverArtwork
                    coverDataUrl={activeTrack.coverDataUrl || sharedCover || undefined}
                    alt="Artwork Preview"
                    className="h-full w-full"
                  />
                </button>

                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm font-extrabold text-white">Cover Artwork (HD)</p>
                  <p className="text-[11px] leading-relaxed text-white/70">
                    {activeTrack.coverDataUrl || sharedCover
                      ? 'Sharp HD square artwork shown on Now Playing, Search & Library.'
                      : 'No cover? We will use SibaTune Feather Logo as your cover'}
                  </p>
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 text-xs font-black text-black transition active:scale-95"
                    style={primarySongButtonStyle}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{activeTrack.coverDataUrl || sharedCover ? 'Change Cover' : 'Add Artwork ✨'}</span>
                  </button>
                </div>
              </div>

              {/* Core Track Fields */}
              <div className="space-y-3 rounded-[20px] border border-white/10 bg-[#141414]/70 p-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-white/75">
                    Artist <span className="text-[#FFD700]">*</span>
                  </label>
                  <input
                    type="text"
                    value={activeTrack.artist}
                    onFocus={() => setFocusedField('artist')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => updateTrack(activeTrack.localId, {artist: e.target.value})}
                    placeholder="@aybullo or Artist Name"
                    className={fieldClass('artist', activeTrack.artist)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-white/75">
                    Song Title <span className="text-[#FFD700]">*</span>
                  </label>
                  <input
                    type="text"
                    value={activeTrack.title}
                    onFocus={() => setFocusedField('title')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => updateTrack(activeTrack.localId, {title: e.target.value})}
                    placeholder="Enter song title"
                    className={fieldClass('title', activeTrack.title)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/75">
                      Featured Artist(s)
                    </label>
                    <input
                      type="text"
                      value={activeTrack.featuredArtists}
                      onFocus={() => setFocusedField('featured')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) =>
                        updateTrack(activeTrack.localId, {featuredArtists: e.target.value})
                      }
                      placeholder="e.g. Nombuso"
                      className={fieldClass('featured', activeTrack.featuredArtists)}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/75">
                      Producer(s)
                    </label>
                    <input
                      type="text"
                      value={activeTrack.producers}
                      onFocus={() => setFocusedField('producer')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) =>
                        updateTrack(activeTrack.localId, {producers: e.target.value})
                      }
                      placeholder="e.g. Aybullo Beats"
                      className={fieldClass('producer', activeTrack.producers)}
                    />
                  </div>
                </div>
              </div>

              {/* Genres & Moods * */}
              <div className="space-y-3 rounded-[20px] border border-white/10 bg-[#141414]/70 p-4">
                <div>
                  <label className="mb-2 block text-xs font-bold text-white/75">
                    Genres <span className="text-[#FFD700]">*</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {GENRE_CHIPS.map((g) => {
                      const active = activeTrack.genre === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => updateTrack(activeTrack.localId, {genre: g})}
                          className={`min-h-[34px] rounded-full px-3.5 text-xs font-bold transition ${
                            active
                              ? 'bg-[#FFD700] text-black shadow-[0_0_12px_rgba(255,215,0,0.4)]'
                              : 'border border-white/15 bg-black text-white/75 hover:border-[#FFD700]/45'
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-white/75">Moods</label>
                  <div className="flex flex-wrap gap-1.5">
                    {MOOD_CHIPS.map((m) => {
                      const active = activeTrack.moods.includes(m);
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            const nextMoods = active
                              ? activeTrack.moods.filter((x) => x !== m)
                              : [...activeTrack.moods, m];
                            updateTrack(activeTrack.localId, {moods: nextMoods});
                          }}
                          className={`min-h-[32px] rounded-full px-3 text-[11px] font-bold transition ${
                            active
                              ? 'border border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                              : 'border border-white/15 bg-black text-white/65 hover:text-white'
                          }`}
                        >
                          #{m}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Release + Album + Publisher + Explicit */}
              <div className="space-y-3 rounded-[20px] border border-white/10 bg-[#141414]/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white/75">Release Timing</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateAllTracksShared({releaseMode: 'now'})}
                      className={`rounded-full px-3.5 py-1 text-xs font-extrabold transition ${
                        activeTrack.releaseMode === 'now'
                          ? 'bg-[#FFD700] text-black'
                          : 'border border-white/15 bg-black text-white/70'
                      }`}
                    >
                      Release Now
                    </button>
                    <button
                      type="button"
                      onClick={() => updateAllTracksShared({releaseMode: 'schedule'})}
                      className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-extrabold transition ${
                        activeTrack.releaseMode === 'schedule'
                          ? 'bg-[#FFD700] text-black'
                          : 'border border-white/15 bg-black text-white/70'
                      }`}
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>Schedule</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/75">
                      Release Date
                    </label>
                    <input
                      type="date"
                      value={activeTrack.releaseDate}
                      onFocus={() => setFocusedField('date')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) => updateAllTracksShared({releaseDate: e.target.value})}
                      className={fieldClass('date', activeTrack.releaseDate)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/75">
                      Release Time
                    </label>
                    <input
                      type="time"
                      value={activeTrack.releaseTime}
                      onFocus={() => setFocusedField('time')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) => updateAllTracksShared({releaseTime: e.target.value})}
                      className={fieldClass('time', activeTrack.releaseTime)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/75">Album</label>
                    <input
                      type="text"
                      value={activeTrack.album}
                      onFocus={() => setFocusedField('album')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) => updateAllTracksShared({album: e.target.value})}
                      placeholder={uploadType === 'single' ? 'Single (optional)' : 'Album Name'}
                      className={fieldClass('album', activeTrack.album)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/75">Publisher</label>
                    <input
                      type="text"
                      value={activeTrack.publisher}
                      onFocus={() => setFocusedField('publisher')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) => updateAllTracksShared({publisher: e.target.value})}
                      placeholder="© / SibaTune"
                      className={fieldClass('publisher', activeTrack.publisher)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/75">
                      Production / Record Label
                    </label>
                    <input
                      type="text"
                      value={activeTrack.recordLabel}
                      onFocus={() => setFocusedField('recordLabel')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) => updateAllTracksShared({recordLabel: e.target.value})}
                      placeholder="e.g. Piano Hub / Production Name"
                      className={fieldClass('recordLabel', activeTrack.recordLabel)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-white/75">
                      Location (Country-&gt;Province-&gt;City)
                    </label>
                    <input
                      type="text"
                      value={activeTrack.locationTag}
                      onFocus={() => setFocusedField('locationTag')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) => updateAllTracksShared({locationTag: e.target.value})}
                      placeholder="South Africa->Gauteng->Johannesburg"
                      className={fieldClass('locationTag', activeTrack.locationTag)}
                    />
                  </div>
                </div>

                {/* Explicit Toggle */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-bold text-white/75">Content Advisory</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => updateTrack(activeTrack.localId, {isExplicit: false})}
                      className={`rounded-full px-3.5 py-1 text-xs font-extrabold transition ${
                        !activeTrack.isExplicit
                          ? 'bg-[#FFD700] text-black'
                          : 'border border-white/15 bg-black text-white/65'
                      }`}
                    >
                      Clean
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTrack(activeTrack.localId, {isExplicit: true})}
                      className={`rounded-full px-3.5 py-1 text-xs font-extrabold transition ${
                        activeTrack.isExplicit
                          ? 'bg-[#FFD700] text-black'
                          : 'border border-white/15 bg-black text-white/65'
                      }`}
                    >
                      Explicit (E)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-white/75">Description</label>
                  <textarea
                    rows={2}
                    value={activeTrack.description}
                    onFocus={() => setFocusedField('desc')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) =>
                      updateTrack(activeTrack.localId, {description: e.target.value})
                    }
                    placeholder="Story behind the track, inspiration, shoutouts..."
                    className={`w-full rounded-[14px] border bg-[#141414] p-3 text-xs text-white placeholder-white/35 focus:outline-none ${
                      focusedField === 'desc' || activeTrack.description.trim()
                        ? 'border-[#FFD700]'
                        : 'border-white/15'
                    }`}
                  />
                </div>
              </div>

              {/* Additional Metadata (ISRC / UPC) */}
              <div className="rounded-[20px] border border-white/10 bg-[#141414]/70 p-4">
                <button
                  type="button"
                  onClick={() => setShowAdditionalMeta((p) => !p)}
                  className="flex w-full items-center justify-between text-xs font-extrabold text-[#FFD700]"
                >
                  <span>Additional Metadata (ISRC, UPC)</span>
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${
                      showAdditionalMeta ? 'rotate-90' : ''
                    }`}
                  />
                </button>
                {showAdditionalMeta && (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={activeTrack.isrc}
                      onChange={(e) => updateTrack(activeTrack.localId, {isrc: e.target.value})}
                      placeholder="ISRC Code"
                      className="min-h-[40px] rounded-xl border border-white/15 bg-black px-3 text-xs text-white focus:border-[#FFD700] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={activeTrack.upc}
                      onChange={(e) => updateAllTracksShared({upc: e.target.value})}
                      placeholder="UPC Barcode"
                      className="min-h-[40px] rounded-xl border border-white/15 bg-black px-3 text-xs text-white focus:border-[#FFD700] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Optional Karaoke Lyrics + Auto-Sync */}
              <div className="rounded-[20px] border border-white/10 bg-[#141414]/70 p-4">
                <button
                  type="button"
                  onClick={() => setShowLyricsPanel((p) => !p)}
                  className="flex w-full items-center justify-between text-xs font-extrabold text-[#FFD700]"
                >
                  <span>Lyrics &amp; Auto-Sync Karaoke (Optional)</span>
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${
                      showLyricsPanel ? 'rotate-90' : ''
                    }`}
                  />
                </button>
                {showLyricsPanel && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        disabled={!activeTrack.lyrics.trim() || syncingId === activeTrack.localId}
                        onClick={() => handleAutoSyncLyrics(activeTrack)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#FFD700]/60 bg-[#FFD700]/15 px-3 py-1 text-[11px] font-extrabold text-[#FFD700] disabled:opacity-40"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>
                          {syncingId === activeTrack.localId
                            ? 'Syncing...'
                            : activeTrack.syncedLyrics.length > 0
                              ? `Synced (${activeTrack.language}) ✓`
                              : 'Auto-Sync Lyrics ⚡'}
                        </span>
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={activeTrack.lyrics}
                      onChange={(e) =>
                        updateTrack(activeTrack.localId, {
                          lyrics: e.target.value,
                          syncedLyrics: [],
                        })
                      }
                      placeholder="Paste lyrics or [00:15.00] LRC lines (English, isiZulu, isiXhosa, Sesotho...)"
                      className="w-full rounded-xl border border-white/15 bg-black p-3 text-xs text-white placeholder-white/35 focus:border-[#FFD700] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ======================= STEP 4: SONG DETAILS PREVIEW ======================= */}
          {step === 4 && previewTrack && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-4 rounded-[20px] border border-[#FFD700]/45 bg-[#141414] p-4 shadow-lg">
                <CoverArtwork
                  coverDataUrl={previewTrack.coverDataUrl || sharedCover}
                  alt={previewTrack.title}
                  watermarkSize="sm"
                  className="h-20 w-20 shrink-0 rounded-2xl border border-[#FFD700]/60"
                />
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-full border border-[#FFD700]/45 bg-black px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FFD700]">
                    {uploadType === 'album' ? `Album · ${tracks.length} Tracks` : 'Single Drop'}
                  </span>
                  <h3 className="mt-1 truncate text-lg font-black text-white">
                    {previewTrack.title}
                  </h3>
                  <p className="truncate text-xs text-white/65">
                    {step4Artist}
                  </p>
                </div>
              </div>

              {/* EXACT 6-ROW ORDERED SONG DETAILS BOX */}
              <div className="divide-y divide-white/[0.08] rounded-[20px] border border-[#FFD700]/45 bg-[#141414] px-4 text-xs shadow-xl">
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <span className="text-white/55">1. Release Date :</span>
                  <span className="text-right font-bold text-white">{step4ReleaseDate}</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <span className="text-white/55">2. Album :</span>
                  <span className="text-right font-bold text-white">{step4Album}</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <span className="text-white/55">3. Artist name :</span>
                  <span className="text-right font-bold text-white">{step4Artist}</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <span className="text-white/55">4. Producer :</span>
                  <span className="text-right font-bold text-white">{step4Producer}</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <span className="text-white/55">5. Genre :</span>
                  <span className="text-right font-bold text-white">{step4Genre}</span>
                </div>
                <div className="flex items-center justify-between gap-3 py-3.5">
                  <span className="text-white/55">6. Publisher :</span>
                  <span className="text-right font-bold text-white">{step4Publisher}</span>
                </div>
              </div>

              {publishError && (
                <div className="rounded-2xl border border-[#FF2E4D]/70 bg-[#1A080C] px-4 py-3 text-xs font-bold text-[#FF7A8F]">
                  {publishError}
                </div>
              )}
            </div>
          )}

          {/* ======================= STEP 5: CONGRATULATIONS + SHARE CARD ======================= */}
          {step === 5 && (
            <div className="relative flex flex-col items-center pt-1 text-center">
              {/* Animated Gold Confetti */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden"
              >
                {CONFETTI_PIECES.map((piece, idx) => (
                  <span
                    key={idx}
                    style={{
                      left: piece.left,
                      animationDelay: piece.delay,
                      backgroundColor: piece.color,
                    }}
                    className="animate-gold-confetti absolute top-0 h-2.5 w-1.5 rounded-sm"
                  />
                ))}
              </div>

              <h2 className="relative z-10 text-[26px] font-black leading-tight text-white">
                Congratulations! 🎉
              </h2>
              <p className="relative z-10 mt-1 text-xs font-medium text-white/75">
                Your upload is live! Fans see it in 1-2 mins.
              </p>

              {/* Share Card */}
              <div
                className="relative z-10 mt-4 flex w-full max-w-[320px] flex-col items-center rounded-[20px] border border-[#FFD700] bg-[#0A0A0A] p-5 text-center"
                style={{
                  boxShadow:
                    '0 0 28px rgba(255,215,0, 0.4), 0 0 18px rgba(255, 215, 0, 0.25)',
                }}
              >
                <PremiumALogo size={54} showWordmark />

                <p className="mt-3 text-[32px] font-black leading-none tracking-wider text-white">
                  NOW
                </p>
                <p className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#FFD700]">
                  ON SibaTune
                </p>

                <div className="mt-4 w-full max-w-[184px] overflow-hidden rounded-[14px]">
                  <CoverArtwork
                    coverDataUrl={primaryPublished?.coverDataUrl || sharedCover}
                    alt={primaryPublished?.title || 'AYBULLO Release'}
                    watermarkSize="md"
                    className="aspect-square w-full rounded-[14px]"
                  />
                </div>

                <p className="mt-3.5 w-full truncate text-base font-black text-white">
                  {primaryPublished?.title || activeTrack?.title} 🔥
                </p>
                <p className="mt-0.5 w-full truncate text-xs font-semibold text-white/65">
                  {primaryPublished?.artist || activeTrack?.artist}
                </p>
              </div>

              {/* Share & Copy Actions */}
              <div className="mt-4 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleNativeOrWhatsAppShare}
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-full px-4 text-xs font-black text-black transition active:scale-95"
                  style={primarySongButtonStyle}
                >
                  <Send className="h-4 w-4" />
                  <span>Share to WhatsApp / TikTok</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#FFD700]/70 bg-[#141414] px-4 text-xs font-extrabold text-[#FFD700] transition hover:bg-[#FFD700]/15 active:scale-95"
                >
                  {copyStatus === 'copied' ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copied! ✓</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>

              {/* Boost Card */}
              <button
                type="button"
                onClick={handleBoostTrack}
                className="mt-3 flex min-h-[54px] w-full items-center justify-between rounded-[20px] border border-[#FFD700] bg-gradient-to-r from-[#241C04] via-[#141414] to-[#141006] px-4 py-3 text-left shadow-[0_0_20px_rgba(255,215,0,0.2)] transition hover:border-[#FFD700]"
              >
                <div>
                  <p className="text-sm font-black text-[#FFD700]">Boost your track 🚀</p>
                  <p className="text-xs text-white/75">
                    {copyStatus === 'boosted'
                      ? 'Share link copied & opened! Get to more listeners.'
                      : 'Get to more listeners!'}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#FFD700]" />
              </button>
            </div>
          )}
        </div>

        {/* STICKY FOOTER CONTINUE / PUBLISH CTA (STEPS 1-4) */}
        {step < 5 && (
          <div className="border-t border-white/10 bg-black/90 px-5 py-4 backdrop-blur-md">
            {step === 1 && (
              <button
                type="button"
                onClick={handleContinueFromStep1}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-black text-black transition active:scale-[0.99]"
                style={primarySongButtonStyle}
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                disabled={!allTracksUploaded}
                onClick={() => setStep(3)}
                className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-black transition ${
                  allTracksUploaded
                    ? 'text-black active:scale-[0.99]'
                    : 'cursor-not-allowed bg-[#262626] text-white/40'
                }`}
                style={allTracksUploaded ? primarySongButtonStyle : undefined}
              >
                <span>
                  {allTracksUploaded ? 'Continue' : 'Upload audio to continue'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                disabled={!isStep3Valid}
                onClick={() => setStep(4)}
                className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-black transition ${
                  isStep3Valid
                    ? 'text-black active:scale-[0.99]'
                    : 'cursor-not-allowed bg-[#262626] text-white/40'
                }`}
                style={isStep3Valid ? primarySongButtonStyle : undefined}
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 4 && (
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublishFinal}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-black text-black transition active:scale-[0.99] disabled:opacity-60"
                style={primarySongButtonStyle}
              >
                {publishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Publishing Live...</span>
                  </>
                ) : (
                  <span>
                    {uploadType === 'album' && tracks.length > 1
                      ? `Publish Album (${tracks.length} Tracks) 🚀`
                      : 'Publish Track 🚀'}
                  </span>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
