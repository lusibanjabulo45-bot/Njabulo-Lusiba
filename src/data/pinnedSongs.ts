import type {Song} from '../types/music';

/**
 * All demo/seed songs removed so only real uploaded tracks appear.
 * Upcoming MAKHEDAMA album lives separately and remains untouched.
 */
export const PINNED_SONGS: readonly Song[] = [];

export const PINNED_SONG_IDS = new Set<string>();
