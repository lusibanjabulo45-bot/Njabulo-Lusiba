import type {ArtistProfile, Song, VideoItem} from '../types/music';

export const FEATURED_ARTISTS: ArtistProfile[] = [
  {
    id: 'artist-aybullo',
    name: 'AYBULLO',
    subtitle: "Amapiano · Mzansi · BAB'LUSIBA",
    bio: "South African Amapiano artist and producer behind Udlala Ngam, Imali, Ke Spikirikiri, Asinavalo, Imikhuleko, Luxury Lifestyle, and the upcoming album MAKHEDAMA.",
    imageUrl: '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg',
    keywords: ['aybullo', 'amapiano', 'mzansi', 'bablusiba', "bab'lusiba", 'makhedama', 'luxury'],
  },
  {
    id: 'artist-nombuso',
    name: 'Nombuso',
    subtitle: 'Featured Vocalist · BAB\'LUSIBA',
    bio: 'Featured vocalist on AYBULLO hits including Udlala Ngam, Imali, and Asinavalo.',
    keywords: ['nombuso', 'aybullo', 'udlala', 'imali', 'asinavalo'],
  },
  {
    id: 'artist-bablusiba',
    name: "BAB'LUSIBA",
    subtitle: 'Music Collective & Label',
    bio: "Official home of AYBULLO's pinned releases, beats, videos, and MAKHEDAMA.",
    keywords: ['bablusiba', "bab'lusiba", 'aybullo', 'music'],
  },
];

export const CATALOG_SEARCH_SONGS: Song[] = [
  {
    id: 'catalog-luxury-lifestyle',
    title: 'AYBULLO - LUXURY LIFESTYLE',
    artist: 'AYBULLO',
    link: 'https://www.youtube.com/results?search_query=AYBULLO+LUXURY+LIFESTYLE',
    pinned: false,
    addedAt: 6,
    kind: 'song',
  },
];

export const CATALOG_VIDEOS: VideoItem[] = [
  {
    id: 'catalog-video-makhedama',
    title: 'AYBULLO - MAKHEDAMA (Official Video Teaser)',
    artist: 'AYBULLO',
    url: 'https://www.youtube.com/results?search_query=AYBULLO+MAKHEDAMA',
    addedAt: 1,
    isCatalogFeatured: true,
  },
  {
    id: 'catalog-video-luxury-lifestyle',
    title: 'AYBULLO - LUXURY LIFESTYLE (Official Video)',
    artist: 'AYBULLO',
    url: 'https://www.youtube.com/results?search_query=AYBULLO+LUXURY+LIFESTYLE',
    addedAt: 2,
    isCatalogFeatured: true,
  },
];
