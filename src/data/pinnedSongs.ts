import type {Song} from '../types/music';

export const PINNED_SONGS: readonly Song[] = [
  {
    id: 'bablusiba-udlala-ngam',
    title: 'Aybullo - Udlala Ngam feat. Nombuso',
    artist: 'Aybullo',
    link: 'https://share.google/3pHoRVdEttOFAByqQ',
    pinned: true,
    addedAt: 1,
    kind: 'song',
  },
  {
    id: 'bablusiba-imali',
    title: 'Aybullo - Imali feat. Nombuso',
    artist: 'Aybullo',
    link: 'https://share.google/d4YpDHQuTRL9qXbE7',
    pinned: true,
    addedAt: 2,
    kind: 'song',
  },
  {
    id: 'bablusiba-ke-spikirikiri',
    title: 'Aybullo - Ke Spikirikiri',
    artist: 'Aybullo',
    link: 'https://share.google/Tqv8cLzHd5NU3SRjV',
    pinned: true,
    addedAt: 3,
    kind: 'song',
  },
  {
    id: 'bablusiba-asinavalo',
    title: 'Aybullo & Nombuso - Asinavalo',
    artist: 'Aybullo',
    link: 'https://share.google/WiDbmgvbJcSYdgiHz',
    pinned: true,
    addedAt: 4,
    kind: 'song',
  },
  {
    id: 'bablusiba-imikhuleko',
    title: 'Aybullo - Imikhuleko (Instrumental)',
    artist: 'Aybullo',
    link: 'https://share.google/mzoECo4g4Qp4Cc7Ob',
    pinned: true,
    isInstrumental: true,
    addedAt: 5,
    kind: 'song',
  },
];

export const PINNED_SONG_IDS = new Set(PINNED_SONGS.map((s) => s.id));
