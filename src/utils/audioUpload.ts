export const MAX_AUDIO_BYTES = 250 * 1024 * 1024;

export const ACCEPTED_AUDIO_ACCEPT =
  '.mp3,.flac,.wav,.aiff,.aif,.ogg,.m4a,audio/mpeg,audio/flac,audio/wav,audio/aiff,audio/ogg,audio/mp4';

export function formatMB(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) return '0.1';
  return mb.toFixed(1);
}

export function formatTransferSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function uploadAudioWithProgress(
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
