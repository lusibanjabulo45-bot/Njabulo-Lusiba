import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OWNER_CANONICAL_PROFILE,
  OWNER_PROFILE_ID,
  SEED_ARTIST_PROFILES,
  applyCanonicalFloors,
  isOwnerEmail,
  resolveArtistProfileIdFromName,
  sanitizeUsername,
} from '../data/socialSeed';
import {OperationType, auth, db, googleProvider, handleFirestoreError} from '../firebase';
import type {
  AudiobookChapter,
  BeatChatMessage,
  BeatChatThread,
  BeatPriceOption,
  FollowEdge,
  Playlist,
  SocialProfile,
  Song,
  SongComment,
  SongStats,
  SyncedLyricLine,
  UserDownloadRecord,
} from '../types/music';
import {
  mergeStudioStyleWithDefaults,
  saveLocalStudioStyle,
  type StudioStyleConfig,
} from '../types/studioStyle';

const LOCAL_PLAYS_KEY = 'aybullo_song_plays_v1';

export function getActorProfileId(user: User): string {
  if (isOwnerEmail(user.email) && user.emailVerified) {
    return OWNER_PROFILE_ID;
  }
  return user.uid;
}

export function loadLocalSongPlays(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LOCAL_PLAYS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalSongPlays(map: Record<string, number>): void {
  try {
    localStorage.setItem(LOCAL_PLAYS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota
  }
}

function mapDocToProfile(data: Record<string, unknown>, fallbackId: string): SocialProfile {
  const base: SocialProfile = {
    uid: typeof data.uid === 'string' ? data.uid : fallbackId,
    displayName: typeof data.displayName === 'string' ? data.displayName : 'AYBULLO Fan',
    username: typeof data.username === 'string' ? data.username : 'fan',
    bio: typeof data.bio === 'string' ? data.bio : '',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    isOwner: Boolean(data.isOwner),
    isArtist: Boolean(data.isArtist),
    followersCount: typeof data.followersCount === 'number' ? data.followersCount : 0,
    followingCount: typeof data.followingCount === 'number' ? data.followingCount : 0,
    monthlyListeners: typeof data.monthlyListeners === 'number' ? data.monthlyListeners : 0,
    totalPlays: typeof data.totalPlays === 'number' ? data.totalPlays : 0,
    songsCount: typeof data.songsCount === 'number' ? data.songsCount : 0,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
  return applyCanonicalFloors(base);
}

const GOOGLE_REDIRECT_FLAG_KEY = 'sibatune_google_redirect_pending';

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)) {
    return true;
  }
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) &&
    window.innerWidth <= 900
  );
}

export function isRedirectPending(): boolean {
  try {
    return sessionStorage.getItem(GOOGLE_REDIRECT_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearRedirectPending(): void {
  try {
    sessionStorage.removeItem(GOOGLE_REDIRECT_FLAG_KEY);
  } catch {
    // ignore storage restrictions
  }
}

function markRedirectPending(): void {
  try {
    sessionStorage.setItem(GOOGLE_REDIRECT_FLAG_KEY, '1');
  } catch {
    // ignore storage restrictions
  }
}

export async function consumeGoogleRedirectResult(): Promise<{
  user: User | null;
  wasPending: boolean;
  error: unknown | null;
}> {
  const wasPending = isRedirectPending();
  try {
    const result = await getRedirectResult(auth);
    clearRedirectPending();
    return {
      user: result?.user ?? null,
      wasPending,
      error: null,
    };
  } catch (err) {
    clearRedirectPending();
    console.error('[SibaTune Auth] Google redirect result error:', err);
    return {
      user: null,
      wasPending,
      error: err,
    };
  }
}

export async function signInWithGoogleSmart(): Promise<{
  mode: 'popup' | 'redirect';
  user: User | null;
}> {
  // Always prefer full-page redirect on mobile browsers so popups are never blocked
  if (isMobileBrowser()) {
    markRedirectPending();
    await signInWithRedirect(auth, googleProvider);
    return {mode: 'redirect', user: null};
  }

  // On desktop, try popup first and automatically fall back to redirect if blocked
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    clearRedirectPending();
    return {mode: 'popup', user: cred.user};
  } catch (err) {
    const code = (err as {code?: string})?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      console.warn('[SibaTune Auth] Popup blocked, falling back to redirect:', code);
      markRedirectPending();
      await signInWithRedirect(auth, googleProvider);
      return {mode: 'redirect', user: null};
    }
    throw err;
  }
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithGoogleSmart();
  if (!result.user) {
    throw new Error('Redirect started');
  }
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmail(payload: {
  email: string;
  password: string;
  displayName: string;
  username: string;
}): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, payload.email.trim(), payload.password);
  const cleanName = payload.displayName.trim().slice(0, 60) || 'AYBULLO Fan';
  await updateProfile(cred.user, {displayName: cleanName}).catch(() => {});
  await ensureSeedArtists();
  await ensureUserProfileOnAuth(cred.user, cleanName, payload.username);
  return cred.user;
}

export async function logoutFirebaseUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureSeedArtists(): Promise<void> {
  if (!auth.currentUser) return;
  const isOwnerSession =
    isOwnerEmail(auth.currentUser.email) && auth.currentUser.emailVerified;

  for (const seed of SEED_ARTIST_PROFILES) {
    const path = `profiles/${seed.uid}`;
    try {
      const ref = doc(db, 'profiles', seed.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...seed,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (seed.uid === OWNER_PROFILE_ID && isOwnerSession) {
        const d = snap.data() as Record<string, unknown>;
        if (typeof d.followersCount === 'number' && d.followersCount >= 900000) {
          await updateDoc(ref, {
            followersCount: OWNER_CANONICAL_PROFILE.followersCount,
            followingCount: OWNER_CANONICAL_PROFILE.followingCount,
            monthlyListeners: OWNER_CANONICAL_PROFILE.monthlyListeners,
            totalPlays: OWNER_CANONICAL_PROFILE.totalPlays,
            songsCount: OWNER_CANONICAL_PROFILE.songsCount,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

export async function ensureUserProfileOnAuth(
  user: User,
  customDisplayName?: string,
  customUsername?: string,
): Promise<SocialProfile> {
  const privatePath = `usersPrivate/${user.uid}`;
  try {
    const privRef = doc(db, 'usersPrivate', user.uid);
    const privSnap = await getDoc(privRef);
    if (!privSnap.exists()) {
      await setDoc(privRef, {
        uid: user.uid,
        email: (user.email || '').slice(0, 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privRef, {
        email: (user.email || '').slice(0, 160),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  const actorProfileId = getActorProfileId(user);
  const profilePath = `profiles/${actorProfileId}`;

  try {
    const profileRef = doc(db, 'profiles', actorProfileId);
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      return mapDocToProfile(snap.data() as Record<string, unknown>, actorProfileId);
    }

    if (actorProfileId === OWNER_PROFILE_ID) {
      const ownerDoc = {
        ...OWNER_CANONICAL_PROFILE,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(profileRef, ownerDoc);
      return OWNER_CANONICAL_PROFILE;
    }

    const fallbackName =
      customDisplayName?.trim() ||
      user.displayName?.trim() ||
      user.email?.split('@')[0] ||
      'AYBULLO Fan';
    const cleanName = fallbackName.slice(0, 60);
    const cleanUsername = sanitizeUsername(
      customUsername?.trim() || `${cleanName}${user.uid.slice(0, 4)}`,
    );

    const newProfile: SocialProfile = {
      uid: actorProfileId,
      displayName: cleanName,
      username: cleanUsername,
      bio: '',
      photoUrl: user.photoURL && user.photoURL.length <= 200000 ? user.photoURL : '',
      isOwner: false,
      isArtist: false,
      followersCount: 0,
      followingCount: 0,
      monthlyListeners: 0,
      totalPlays: 0,
      songsCount: 0,
    };

    await setDoc(profileRef, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateMyProfile(
  profileId: string,
  updates: {
    displayName: string;
    username: string;
    bio: string;
    photoUrl: string;
  },
): Promise<SocialProfile> {
  const path = `profiles/${profileId}`;
  const cleanBio = updates.bio.slice(0, 256);
  const cleanName = updates.displayName.trim().slice(0, 60) || 'AYBULLO Fan';
  const cleanUsername =
    profileId === OWNER_PROFILE_ID ? 'aybullo' : sanitizeUsername(updates.username);

  try {
    const ref = doc(db, 'profiles', profileId);
    await updateDoc(ref, {
      displayName: cleanName,
      username: cleanUsername,
      bio: cleanBio,
      photoUrl: updates.photoUrl.slice(0, 200000),
      updatedAt: serverTimestamp(),
    });
    const updatedSnap = await getDoc(ref);
    if (updatedSnap.exists()) {
      return mapDocToProfile(updatedSnap.data() as Record<string, unknown>, profileId);
    }
    return applyCanonicalFloors({
      uid: profileId,
      displayName: cleanName,
      username: cleanUsername,
      bio: cleanBio,
      photoUrl: updates.photoUrl,
      isOwner: profileId === OWNER_PROFILE_ID,
      isArtist: profileId === OWNER_PROFILE_ID,
      followersCount: 0,
      followingCount: 0,
      monthlyListeners: 0,
      totalPlays: 0,
      songsCount: 0,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllProfiles(): Promise<SocialProfile[]> {
  const path = 'profiles';
  try {
    const q = query(collection(db, 'profiles'), limit(100));
    const snap = await getDocs(q);
    const byId = new Map<string, SocialProfile>();

    for (const seed of SEED_ARTIST_PROFILES) {
      byId.set(seed.uid, seed);
    }

    snap.forEach((docSnap) => {
      const mapped = mapDocToProfile(docSnap.data() as Record<string, unknown>, docSnap.id);
      byId.set(mapped.uid, mapped);
    });

    return Array.from(byId.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyFollowingIds(actorProfileId: string): Promise<Set<string>> {
  const path = `profiles/${actorProfileId}/following`;
  try {
    const q = query(collection(db, 'profiles', actorProfileId, 'following'), limit(200));
    const snap = await getDocs(q);
    const set = new Set<string>();
    snap.forEach((d) => set.add(d.id));
    return set;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyFollowerIds(actorProfileId: string): Promise<Set<string>> {
  const path = `profiles/${actorProfileId}/followers`;
  try {
    const q = query(collection(db, 'profiles', actorProfileId, 'followers'), limit(200));
    const snap = await getDocs(q);
    const set = new Set<string>();
    snap.forEach((d) => set.add(d.id));
    return set;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchFollowList(
  profileId: string,
  kind: 'followers' | 'following',
): Promise<FollowEdge[]> {
  const path = `profiles/${profileId}/${kind}`;
  try {
    const q = query(
      collection(db, 'profiles', profileId, kind),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        actorUid: typeof data.actorUid === 'string' ? data.actorUid : d.id,
        targetUid: typeof data.targetUid === 'string' ? data.targetUid : profileId,
        displayName: typeof data.displayName === 'string' ? data.displayName : 'Fan',
        username: typeof data.username === 'string' ? data.username : 'fan',
        photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
        followersCount: typeof data.followersCount === 'number' ? data.followersCount : 0,
        isOwner: Boolean(data.isOwner),
        createdAt: data.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleFollowProfile(
  actorProfile: SocialProfile,
  targetProfile: SocialProfile,
  currentlyFollowing: boolean,
): Promise<{
  followingNow: boolean;
  updatedActorFollowingCount: number;
  updatedTargetFollowersCount: number;
}> {
  if (actorProfile.uid === targetProfile.uid) {
    return {
      followingNow: false,
      updatedActorFollowingCount: actorProfile.followingCount,
      updatedTargetFollowersCount: targetProfile.followersCount,
    };
  }

  await ensureSeedArtists();

  const targetRef = doc(db, 'profiles', targetProfile.uid);
  const actorRef = doc(db, 'profiles', actorProfile.uid);
  const followerEdgeRef = doc(db, 'profiles', targetProfile.uid, 'followers', actorProfile.uid);
  const followingEdgeRef = doc(db, 'profiles', actorProfile.uid, 'following', targetProfile.uid);

  let latestTargetFollowers = targetProfile.followersCount;
  let latestActorFollowing = actorProfile.followingCount;

  try {
    const [tSnap, aSnap] = await Promise.all([getDoc(targetRef), getDoc(actorRef)]);
    if (tSnap.exists()) {
      const d = tSnap.data() as Record<string, unknown>;
      latestTargetFollowers = typeof d.followersCount === 'number' ? d.followersCount : latestTargetFollowers;
    }
    if (aSnap.exists()) {
      const d = aSnap.data() as Record<string, unknown>;
      latestActorFollowing = typeof d.followingCount === 'number' ? d.followingCount : latestActorFollowing;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `profiles/${targetProfile.uid}`);
  }

  const batch = writeBatch(db);

  if (currentlyFollowing) {
    const floor = targetProfile.isOwner ? OWNER_CANONICAL_PROFILE.followersCount : 0;
    const nextTargetFollowers = Math.max(floor, latestTargetFollowers - 1);
    const nextActorFollowing = Math.max(0, latestActorFollowing - 1);

    batch.delete(followerEdgeRef);
    batch.delete(followingEdgeRef);
    batch.update(targetRef, {
      followersCount: nextTargetFollowers,
      updatedAt: serverTimestamp(),
    });
    batch.update(actorRef, {
      followingCount: nextActorFollowing,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return {
        followingNow: false,
        updatedActorFollowingCount: nextActorFollowing,
        updatedTargetFollowersCount: nextTargetFollowers,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `profiles/${targetProfile.uid}/followers`);
    }
  } else {
    const nextTargetFollowers = latestTargetFollowers + 1;
    const nextActorFollowing = latestActorFollowing + 1;

    batch.set(followerEdgeRef, {
      actorUid: actorProfile.uid,
      targetUid: targetProfile.uid,
      displayName: actorProfile.displayName.slice(0, 60),
      username: actorProfile.username.slice(0, 32),
      photoUrl: (actorProfile.photoUrl || '').slice(0, 200000),
      followersCount: actorProfile.followersCount,
      isOwner: actorProfile.isOwner,
      createdAt: serverTimestamp(),
    });
    batch.set(followingEdgeRef, {
      actorUid: actorProfile.uid,
      targetUid: targetProfile.uid,
      displayName: targetProfile.displayName.slice(0, 60),
      username: targetProfile.username.slice(0, 32),
      photoUrl: (targetProfile.photoUrl || '').slice(0, 200000),
      followersCount: nextTargetFollowers,
      isOwner: targetProfile.isOwner,
      createdAt: serverTimestamp(),
    });
    batch.update(targetRef, {
      followersCount: nextTargetFollowers,
      updatedAt: serverTimestamp(),
    });
    batch.update(actorRef, {
      followingCount: nextActorFollowing,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return {
        followingNow: true,
        updatedActorFollowingCount: nextActorFollowing,
        updatedTargetFollowersCount: nextTargetFollowers,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `profiles/${targetProfile.uid}/followers`);
    }
  }
}

export async function fetchAllSongStats(): Promise<Record<string, SongStats>> {
  const path = 'songs';
  try {
    const q = query(collection(db, 'songs'), limit(250));
    const snap = await getDocs(q);
    const map: Record<string, SongStats> = {};
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      if (typeof d.title === 'string' && d.title.toLowerCase().includes('akukholula')) {
        return;
      }
      let parsedSynced: SyncedLyricLine[] = [];
      if (typeof d.syncedLyricsJson === 'string' && d.syncedLyricsJson.trim()) {
        try {
          const parsed = JSON.parse(d.syncedLyricsJson);
          if (Array.isArray(parsed)) parsedSynced = parsed as SyncedLyricLine[];
        } catch {
          // ignore malformed synced json
        }
      }
      let parsedMoods: string[] | undefined;
      if (typeof d.moodsJson === 'string' && d.moodsJson.trim()) {
        try {
          const parsedM = JSON.parse(d.moodsJson);
          if (Array.isArray(parsedM)) {
            parsedMoods = parsedM.filter((m): m is string => typeof m === 'string');
          }
        } catch {
          // ignore malformed moods json
        }
      }
      let parsedChapters: AudiobookChapter[] | undefined;
      if (typeof d.chaptersJson === 'string' && d.chaptersJson.trim()) {
        try {
          const parsedC = JSON.parse(d.chaptersJson);
          if (Array.isArray(parsedC)) {
            parsedChapters = parsedC as AudiobookChapter[];
          }
        } catch {
          // ignore malformed chapters json
        }
      }
      const ts = d.createdAt as {toMillis?: () => number} | undefined;
      map[docSnap.id] = {
        songId: docSnap.id,
        title: typeof d.title === 'string' ? d.title : '',
        artist: typeof d.artist === 'string' ? d.artist : '',
        artistProfileId: typeof d.artistProfileId === 'string' ? d.artistProfileId : OWNER_PROFILE_ID,
        plays: typeof d.plays === 'number' ? d.plays : 0,
        weeklyPlays: typeof d.weeklyPlays === 'number' ? d.weeklyPlays : (typeof d.plays === 'number' ? d.plays : 0),
        monthlyPlays: typeof d.monthlyPlays === 'number' ? d.monthlyPlays : (typeof d.plays === 'number' ? d.plays : 0),
        likesCount: typeof d.likesCount === 'number' ? d.likesCount : 0,
        reupsCount: typeof d.reupsCount === 'number' ? d.reupsCount : 0,
        playlistAddsCount: typeof d.playlistAddsCount === 'number' ? d.playlistAddsCount : 0,
        genre: typeof d.genre === 'string' ? d.genre : undefined,
        featuredArtists: typeof d.featuredArtists === 'string' ? d.featuredArtists : undefined,
        producers: typeof d.producers === 'string' ? d.producers : undefined,
        moods: parsedMoods,
        isExplicit: typeof d.isExplicit === 'boolean' ? d.isExplicit : undefined,
        description: typeof d.description === 'string' ? d.description : undefined,
        isrc: typeof d.isrc === 'string' ? d.isrc : undefined,
        upc: typeof d.upc === 'string' ? d.upc : undefined,
        recordLabel: typeof d.recordLabel === 'string' ? d.recordLabel : undefined,
        album: typeof d.album === 'string' ? d.album : undefined,
        releaseDate: typeof d.releaseDate === 'string' ? d.releaseDate : undefined,
        releaseAtMs: typeof d.releaseAtMs === 'number' ? d.releaseAtMs : undefined,
        mediaType: d.mediaType === 'audiobook' ? 'audiobook' : 'music',
        author: typeof d.author === 'string' ? d.author : undefined,
        narrator: typeof d.narrator === 'string' ? d.narrator : undefined,
        category:
          d.category === 'Story' ||
          d.category === 'Motivation' ||
          d.category === 'History' ||
          d.category === 'Comedy'
            ? d.category
            : undefined,
        chapters: parsedChapters,
        isPremiumOnly: typeof d.isPremiumOnly === 'boolean' ? d.isPremiumOnly : undefined,
        isArchived: typeof d.isArchived === 'boolean' ? d.isArchived : undefined,
        previewAudioUrl: typeof d.previewAudioUrl === 'string' ? d.previewAudioUrl : undefined,
        publisher: typeof d.publisher === 'string' ? d.publisher : undefined,
        locationTag: typeof d.locationTag === 'string' ? d.locationTag : undefined,
        coverDataUrl: typeof d.coverDataUrl === 'string' ? d.coverDataUrl : undefined,
        audioUrl: typeof d.audioUrl === 'string' ? d.audioUrl : undefined,
        audioFingerprint: typeof d.audioFingerprint === 'string' ? d.audioFingerprint : undefined,
        lyrics: typeof d.lyrics === 'string' ? d.lyrics : undefined,
        syncedLyrics: parsedSynced,
        language: typeof d.language === 'string' ? d.language : undefined,
        durationSec: typeof d.durationSec === 'number' ? d.durationSec : undefined,
        isUploaded: Boolean(d.isUploaded),
        uploaderUid: typeof d.uploaderUid === 'string' ? d.uploaderUid : undefined,
        kind: d.kind === 'beat' ? 'beat' : 'song',
        beatPrice:
          d.beatPrice === 'FREE' ||
          d.beatPrice === 'R50' ||
          d.beatPrice === 'R100' ||
          d.beatPrice === 'R200'
            ? d.beatPrice
            : undefined,
        bpm: typeof d.bpm === 'number' && d.bpm > 0 ? d.bpm : undefined,
        createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : undefined,
      };
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishUploadedSongToFirestore(song: Song): Promise<void> {
  if (!auth.currentUser) return;
  const artistProfileId = resolveArtistProfileIdFromName(song.artist);
  const path = `songs/${song.id}`;
  try {
    const syncedJson =
      Array.isArray(song.syncedLyrics) && song.syncedLyrics.length > 0
        ? JSON.stringify(song.syncedLyrics).slice(0, 39000)
        : '';

    const moodsJson =
      Array.isArray(song.moods) && song.moods.length > 0
        ? JSON.stringify(song.moods.slice(0, 10)).slice(0, 600)
        : '';

    await setDoc(doc(db, 'songs', song.id), {
      songId: song.id,
      title: song.title.slice(0, 140),
      artist: song.artist.slice(0, 80),
      artistProfileId,
      plays: 0,
      weeklyPlays: 0,
      monthlyPlays: 0,
      likesCount: 0,
      reupsCount: 0,
      playlistAddsCount: 0,
      genre: (song.genre || 'Amapiano').slice(0, 60),
      featuredArtists: (song.featuredArtists || '').slice(0, 140),
      producers: (song.producers || '').slice(0, 140),
      moodsJson,
      isExplicit: Boolean(song.isExplicit),
      description: (song.description || '').slice(0, 1200),
      isrc: (song.isrc || '').slice(0, 40),
      upc: (song.upc || '').slice(0, 40),
      recordLabel: (song.recordLabel || '').slice(0, 120),
      album: (song.album || '').slice(0, 120),
      releaseDate: (song.releaseDate || new Date().toISOString().slice(0, 10)).slice(0, 40),
      ...(typeof song.releaseAtMs === 'number' ? {releaseAtMs: song.releaseAtMs} : {}),
      mediaType: song.mediaType === 'audiobook' ? 'audiobook' : 'music',
      ...(song.author ? {author: song.author.slice(0, 120)} : {}),
      ...(song.narrator ? {narrator: song.narrator.slice(0, 120)} : {}),
      ...(song.category ? {category: song.category} : {}),
      ...(typeof song.isPremiumOnly === 'boolean' ? {isPremiumOnly: song.isPremiumOnly} : {}),
      ...(typeof song.isArchived === 'boolean' ? {isArchived: song.isArchived} : {}),
      ...(song.previewAudioUrl ? {previewAudioUrl: song.previewAudioUrl.slice(0, 600)} : {}),
      ...(Array.isArray(song.chapters) && song.chapters.length > 0
        ? {chaptersJson: JSON.stringify(song.chapters).slice(0, 39000)}
        : {}),
      publisher: (song.publisher || '© / SibaTune').slice(0, 120),
      locationTag: (song.locationTag || '').slice(0, 120),
      coverDataUrl: (song.coverDataUrl || '').slice(0, 200000),
      audioUrl: (song.link || '').slice(0, 600),
      audioFingerprint: (song.audioFingerprint || '').slice(0, 200),
      lyrics: (song.lyrics || '').slice(0, 16000),
      syncedLyricsJson: syncedJson,
      language: (song.language || 'English').slice(0, 40),
      durationSec: Number(song.durationSec || 0),
      isUploaded: true,
      uploaderUid: auth.currentUser.uid,
      kind: song.kind === 'beat' ? 'beat' : 'song',
      ...(song.beatPrice ? {beatPrice: song.beatPrice} : {}),
      ...(typeof song.bpm === 'number' && Number.isFinite(song.bpm) && song.bpm > 0
        ? {bpm: Math.round(song.bpm)}
        : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAudiobookInFirestore(song: Song): Promise<void> {
  if (!auth.currentUser) return;
  const songRef = doc(db, 'songs', song.id);
  const path = `songs/${song.id}`;
  try {
    const snap = await getDoc(songRef);
    if (!snap.exists()) return;
    await updateDoc(songRef, {
      title: song.title.slice(0, 140),
      artist: song.artist.slice(0, 80),
      author: (song.author || song.artist).slice(0, 120),
      narrator: (song.narrator || '').slice(0, 120),
      category: song.category || 'Story',
      genre: (song.genre || song.category || 'Audiobook').slice(0, 60),
      description: (song.description || '').slice(0, 1200),
      isPremiumOnly: Boolean(song.isPremiumOnly),
      isArchived: Boolean(song.isArchived),
      chaptersJson: JSON.stringify(song.chapters || []).slice(0, 39000),
      durationSec: Number(song.durationSec || 0),
      audioUrl: (song.link || '').slice(0, 600),
      previewAudioUrl: (song.previewAudioUrl || '').slice(0, 600),
      coverDataUrl: (song.coverDataUrl || '').slice(0, 200000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAudiobookFromFirestore(songId: string): Promise<void> {
  if (!auth.currentUser) return;
  const songRef = doc(db, 'songs', songId);
  const path = `songs/${songId}`;
  try {
    await deleteDoc(songRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteStorageUrlIfFirebase(url?: string): Promise<void> {
  if (!url || typeof url !== 'string') return;
  const trimmed = url.trim();
  if (
    !trimmed.startsWith('https://firebasestorage.googleapis.com') &&
    !trimmed.startsWith('gs://')
  ) {
    return;
  }
  try {
    const {deleteObject, getStorage, ref} = await import('firebase/storage');
    const storage = getStorage();
    await deleteObject(ref(storage, trimmed));
  } catch (err) {
    const code = (err as {code?: string})?.code || '';
    if (code !== 'storage/object-not-found') {
      console.warn('[SibaTune Storage] Could not delete file:', code || err);
    }
  }
}

export async function updateSongSyncedLyricsInFirestore(
  song: Song,
  lyrics: string,
  syncedLyrics: SyncedLyricLine[],
  language: string,
): Promise<void> {
  if (!auth.currentUser) return;
  const artistProfileId = resolveArtistProfileIdFromName(song.artist);
  const songRef = doc(db, 'songs', song.id);
  const path = `songs/${song.id}`;
  const syncedJson = JSON.stringify(syncedLyrics).slice(0, 39000);
  try {
    const snap = await getDoc(songRef);
    if (!snap.exists()) {
      await setDoc(songRef, {
        songId: song.id,
        title: song.title.slice(0, 140),
        artist: song.artist.slice(0, 80),
        artistProfileId,
        plays: 0,
        weeklyPlays: 0,
        monthlyPlays: 0,
        likesCount: 0,
        reupsCount: 0,
        playlistAddsCount: 0,
        lyrics: lyrics.slice(0, 16000),
        syncedLyricsJson: syncedJson,
        language: language.slice(0, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(songRef, {
        lyrics: lyrics.slice(0, 16000),
        syncedLyricsJson: syncedJson,
        language: language.slice(0, 40),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordSongPlayInFirestore(song: Song): Promise<{
  songPlays: number;
  artistProfileId: string;
  artistTotalPlays?: number;
}> {
  const artistProfileId = resolveArtistProfileIdFromName(song.artist);
  if (!auth.currentUser) {
    return {songPlays: 0, artistProfileId};
  }

  await ensureSeedArtists();

  const songRef = doc(db, 'songs', song.id);
  const songPath = `songs/${song.id}`;
  let nextSongPlays = 1;

  try {
    const songSnap = await getDoc(songRef);
    if (!songSnap.exists()) {
      await setDoc(songRef, {
        songId: song.id,
        title: song.title.slice(0, 140),
        artist: song.artist.slice(0, 80),
        artistProfileId,
        plays: 1,
        weeklyPlays: 1,
        monthlyPlays: 1,
        likesCount: 0,
        reupsCount: 0,
        playlistAddsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      nextSongPlays = 1;
    } else {
      const data = songSnap.data();
      const prevPlays = typeof data.plays === 'number' ? data.plays : 0;
      const prevWeekly = typeof data.weeklyPlays === 'number' ? data.weeklyPlays : prevPlays;
      const prevMonthly = typeof data.monthlyPlays === 'number' ? data.monthlyPlays : prevPlays;
      nextSongPlays = prevPlays + 1;
      await updateDoc(songRef, {
        plays: nextSongPlays,
        weeklyPlays: prevWeekly + 1,
        monthlyPlays: prevMonthly + 1,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, songPath);
  }

  let nextArtistPlays: number | undefined;
  const artistPath = `profiles/${artistProfileId}`;
  try {
    const artistRef = doc(db, 'profiles', artistProfileId);
    const artistSnap = await getDoc(artistRef);
    if (artistSnap.exists()) {
      const prevTotal =
        typeof artistSnap.data().totalPlays === 'number' ? artistSnap.data().totalPlays : 0;
      nextArtistPlays = prevTotal + 1;
      await updateDoc(artistRef, {
        totalPlays: nextArtistPlays,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, artistPath);
  }

  return {
    songPlays: nextSongPlays,
    artistProfileId,
    artistTotalPlays: nextArtistPlays,
  };
}

export async function incrementSongCounterField(
  song: Song,
  field: 'reupsCount' | 'playlistAddsCount',
): Promise<number> {
  if (!auth.currentUser) return 1;
  const artistProfileId = resolveArtistProfileIdFromName(song.artist);
  const songRef = doc(db, 'songs', song.id);
  try {
    const snap = await getDoc(songRef);
    if (!snap.exists()) {
      await setDoc(songRef, {
        songId: song.id,
        title: song.title.slice(0, 140),
        artist: song.artist.slice(0, 80),
        artistProfileId,
        plays: 0,
        weeklyPlays: 0,
        monthlyPlays: 0,
        likesCount: 0,
        reupsCount: field === 'reupsCount' ? 1 : 0,
        playlistAddsCount: field === 'playlistAddsCount' ? 1 : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return 1;
    }
    const prev = typeof snap.data()[field] === 'number' ? (snap.data()[field] as number) : 0;
    const next = prev + 1;
    await updateDoc(songRef, {
      [field]: next,
      updatedAt: serverTimestamp(),
    });
    return next;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `songs/${song.id}`);
  }
}

export async function toggleSongLikeInFirestore(
  song: Song,
  uid: string,
  profileId: string,
  currentlyLoved: boolean,
): Promise<void> {
  const artistProfileId = resolveArtistProfileIdFromName(song.artist);
  const songRef = doc(db, 'songs', song.id);
  const likeRef = doc(db, 'songs', song.id, 'likes', uid);
  const userLikeRef = doc(db, 'profiles', profileId, 'likedSongs', song.id);

  try {
    const songSnap = await getDoc(songRef);
    if (!songSnap.exists()) {
      await setDoc(songRef, {
        songId: song.id,
        title: song.title.slice(0, 140),
        artist: song.artist.slice(0, 80),
        artistProfileId,
        plays: 0,
        likesCount: currentlyLoved ? 0 : 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (!currentlyLoved) {
        await setDoc(likeRef, {uid, songId: song.id, createdAt: serverTimestamp()});
        await setDoc(userLikeRef, {uid, songId: song.id, createdAt: serverTimestamp()});
      }
      return;
    }

    const prevLikes = typeof songSnap.data().likesCount === 'number' ? songSnap.data().likesCount : 0;
    const nextLikes = currentlyLoved ? Math.max(0, prevLikes - 1) : prevLikes + 1;

    const batch = writeBatch(db);
    if (currentlyLoved) {
      batch.delete(likeRef);
      batch.delete(userLikeRef);
    } else {
      batch.set(likeRef, {uid, songId: song.id, createdAt: serverTimestamp()});
      batch.set(userLikeRef, {uid, songId: song.id, createdAt: serverTimestamp()});
    }
    batch.update(songRef, {
      likesCount: nextLikes,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `songs/${song.id}/likes/${uid}`);
  }
}

export async function fetchUserLikedSongIds(profileId: string): Promise<string[]> {
  const path = `profiles/${profileId}/likedSongs`;
  try {
    const snap = await getDocs(query(collection(db, 'profiles', profileId, 'likedSongs'), limit(300)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncUserDownloadToFirestore(
  profileId: string,
  rec: UserDownloadRecord,
): Promise<void> {
  if (!auth.currentUser) return;
  const path = `profiles/${profileId}/downloads/${rec.songId}`;
  try {
    await setDoc(doc(db, 'profiles', profileId, 'downloads', rec.songId), {
      songId: rec.songId,
      title: rec.title.slice(0, 140),
      artist: rec.artist.slice(0, 80),
      coverDataUrl: (rec.coverDataUrl || '').slice(0, 200000),
      sizeBytes: rec.sizeBytes || 0,
      savedAtMs: rec.savedAtMs,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeUserDownloadFromFirestore(
  profileId: string,
  songId: string,
): Promise<void> {
  if (!auth.currentUser) return;
  const path = `profiles/${profileId}/downloads/${songId}`;
  try {
    await deleteDoc(doc(db, 'profiles', profileId, 'downloads', songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserDownloadsFromFirestore(
  profileId: string,
): Promise<UserDownloadRecord[]> {
  const path = `profiles/${profileId}/downloads`;
  try {
    const snap = await getDocs(query(collection(db, 'profiles', profileId, 'downloads'), limit(200)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        songId: d.id,
        title: typeof data.title === 'string' ? data.title : 'Saved Track',
        artist: typeof data.artist === 'string' ? data.artist : 'AYBULLO',
        coverDataUrl: typeof data.coverDataUrl === 'string' ? data.coverDataUrl : undefined,
        sizeBytes: typeof data.sizeBytes === 'number' ? data.sizeBytes : 0,
        savedAtMs: typeof data.savedAtMs === 'number' ? data.savedAtMs : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncPlaylistToFirestore(
  profileId: string,
  playlist: Playlist,
): Promise<void> {
  if (!auth.currentUser) return;
  const path = `profiles/${profileId}/playlists/${playlist.id}`;
  try {
    await setDoc(doc(db, 'profiles', profileId, 'playlists', playlist.id), {
      id: playlist.id,
      name: playlist.name.slice(0, 100),
      artist: playlist.artist.slice(0, 80),
      coverDataUrl: (playlist.coverDataUrl || '').slice(0, 200000),
      songIds: JSON.stringify(playlist.songIds),
      createdAtMs: playlist.createdAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePlaylistFromFirestore(
  profileId: string,
  playlistId: string,
): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'profiles', profileId, 'playlists', playlistId));
  } catch {
    // ignore missing doc
  }
}

export async function fetchUserPlaylistsFromFirestore(profileId: string): Promise<Playlist[]> {
  const path = `profiles/${profileId}/playlists`;
  try {
    const snap = await getDocs(query(collection(db, 'profiles', profileId, 'playlists'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      let songIds: string[] = [];
      if (typeof data.songIds === 'string') {
        try {
          const parsed = JSON.parse(data.songIds);
          if (Array.isArray(parsed)) songIds = parsed.filter((x): x is string => typeof x === 'string');
        } catch {
          // ignore
        }
      }
      return {
        id: d.id,
        name: typeof data.name === 'string' ? data.name : 'Playlist',
        artist: typeof data.artist === 'string' ? data.artist : 'AYBULLO',
        coverDataUrl: typeof data.coverDataUrl === 'string' ? data.coverDataUrl : undefined,
        songIds,
        createdAt: typeof data.createdAtMs === 'number' ? data.createdAtMs : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitReportToFirestore(payload: {
  kind: 'content_report' | 'problem_report' | 'copyright_alert';
  targetId: string;
  reason: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      reportId,
      reporterUid: auth.currentUser.uid,
      kind: payload.kind,
      targetId: payload.targetId.slice(0, 128),
      reason: payload.reason.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSongComments(songId: string): Promise<SongComment[]> {
  const path = `songs/${songId}/comments`;
  try {
    const q = query(
      collection(db, 'songs', songId, 'comments'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const ts = data.createdAt as {toMillis?: () => number} | undefined;
      return {
        commentId: d.id,
        songId,
        authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
        authorName: typeof data.authorName === 'string' ? data.authorName : 'Fan',
        authorUsername: typeof data.authorUsername === 'string' ? data.authorUsername : 'fan',
        authorPhotoUrl: typeof data.authorPhotoUrl === 'string' ? data.authorPhotoUrl : '',
        authorFollowersCount:
          typeof data.authorFollowersCount === 'number' ? data.authorFollowersCount : 0,
        authorIsOwner: Boolean(data.authorIsOwner),
        text: typeof data.text === 'string' ? data.text : '',
        createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function postSongComment(
  songId: string,
  authorUid: string,
  profile: SocialProfile,
  text: string,
): Promise<SongComment> {
  const trimmed = text.trim().slice(0, 256);
  const commentId = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `songs/${songId}/comments/${commentId}`;

  try {
    await setDoc(doc(db, 'songs', songId, 'comments', commentId), {
      commentId,
      songId,
      authorUid,
      authorName: profile.displayName.slice(0, 60),
      authorUsername: profile.username.slice(0, 32),
      authorPhotoUrl: (profile.photoUrl || '').slice(0, 200000),
      authorFollowersCount: profile.followersCount,
      authorIsOwner: profile.isOwner,
      text: trimmed,
      createdAt: serverTimestamp(),
    });

    return {
      commentId,
      songId,
      authorUid,
      authorName: profile.displayName,
      authorUsername: profile.username,
      authorPhotoUrl: profile.photoUrl,
      authorFollowersCount: profile.followersCount,
      authorIsOwner: profile.isOwner,
      text: trimmed,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSongComment(songId: string, commentId: string): Promise<void> {
  const path = `songs/${songId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'songs', songId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeStudioStyle(
  onUpdate: (style: StudioStyleConfig) => void,
): () => void {
  const ref = doc(db, 'appConfig', 'studioStyle');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data() as Partial<StudioStyleConfig>;
      const merged = mergeStudioStyleWithDefaults(raw);
      saveLocalStudioStyle(merged);
      onUpdate(merged);
    },
    () => {
      // ignore transient network snapshot errors; local & SSE backup still serve
    },
  );
}

export async function saveStudioStyleInFirestore(config: StudioStyleConfig): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isOwnerEmail(user.email) || !user.emailVerified) {
    throw new Error('Only the verified AYBULLO owner can save Studio styles.');
  }

  const ref = doc(db, 'appConfig', 'studioStyle');
  const path = 'appConfig/studioStyle';
  const payload = {
    configId: 'studioStyle',
    buttons: config.buttons,
    homeCaption: {
      ...config.homeCaption,
      text: config.homeCaption.text.slice(0, 120),
    },
    genreCaptions: config.genreCaptions,
    nowPlayingCaption: config.nowPlayingCaption,
    banners: config.banners,
    theme: config.theme,
    updatedByUid: user.uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, {
        buttons: payload.buttons,
        homeCaption: payload.homeCaption,
        genreCaptions: payload.genreCaptions,
        nowPlayingCaption: payload.nowPlayingCaption,
        banners: payload.banners,
        theme: payload.theme,
        updatedByUid: payload.updatedByUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function parseBeatPrice(val: unknown): BeatPriceOption {
  if (val === 'FREE' || val === 'R50' || val === 'R100' || val === 'R200') return val;
  return 'FREE';
}

function mapBeatChatDoc(docId: string, d: Record<string, unknown>): BeatChatThread {
  const updatedTs = d.updatedAt as {toMillis?: () => number} | undefined;
  return {
    chatId: docId,
    beatId: typeof d.beatId === 'string' ? d.beatId : '',
    beatTitle: typeof d.beatTitle === 'string' ? d.beatTitle : 'Beat',
    beatPrice: parseBeatPrice(d.beatPrice),
    beatMood: typeof d.beatMood === 'string' ? d.beatMood : '',
    beatCoverDataUrl: typeof d.beatCoverDataUrl === 'string' ? d.beatCoverDataUrl : '',
    buyerUid: typeof d.buyerUid === 'string' ? d.buyerUid : '',
    buyerName: typeof d.buyerName === 'string' ? d.buyerName : 'Artist',
    buyerUsername: typeof d.buyerUsername === 'string' ? d.buyerUsername : 'artist',
    buyerPhotoUrl: typeof d.buyerPhotoUrl === 'string' ? d.buyerPhotoUrl : '',
    producerUid: typeof d.producerUid === 'string' ? d.producerUid : OWNER_PROFILE_ID,
    producerName: typeof d.producerName === 'string' ? d.producerName : 'AYBULLO',
    producerUsername: typeof d.producerUsername === 'string' ? d.producerUsername : 'aybullo',
    producerPhotoUrl: typeof d.producerPhotoUrl === 'string' ? d.producerPhotoUrl : '',
    lastMessage: typeof d.lastMessage === 'string' ? d.lastMessage : '',
    updatedAtMs:
      updatedTs && typeof updatedTs.toMillis === 'function' ? updatedTs.toMillis() : Date.now(),
  };
}

export function buildBeatChatId(beatId: string, buyerUid: string): string {
  const cleanBeat = beatId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const cleanBuyer = buyerUid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  return `chat_${cleanBeat}_${cleanBuyer}`.slice(0, 128);
}

export async function openOrCreateBeatChat(params: {
  beat: Song;
  buyerProfile: SocialProfile;
  profilesMap: Record<string, SocialProfile>;
}): Promise<BeatChatThread> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please login to chat with the producer.');
  }
  const {beat, buyerProfile, profilesMap} = params;
  const buyerUid = user.uid;
  const chatId = buildBeatChatId(beat.id, buyerUid);
  const chatRef = doc(db, 'chats', chatId);
  const path = `chats/${chatId}`;

  try {
    const existingSnap = await getDoc(chatRef);
    if (existingSnap.exists()) {
      return mapBeatChatDoc(existingSnap.id, existingSnap.data() as Record<string, unknown>);
    }

    const matchedProfile =
      (beat.uploaderUid && profilesMap[beat.uploaderUid]) ||
      Object.values(profilesMap).find(
        (p) => p.displayName.toLowerCase() === (beat.producers || beat.artist).toLowerCase(),
      ) ||
      profilesMap[resolveArtistProfileIdFromName(beat.producers || beat.artist)] ||
      profilesMap[OWNER_PROFILE_ID];

    const producerUid = beat.uploaderUid || matchedProfile?.uid || OWNER_PROFILE_ID;
    const producerName =
      (beat.producers || beat.artist || matchedProfile?.displayName || 'AYBULLO').slice(0, 60);
    const producerUsername = matchedProfile?.username || sanitizeUsername(producerName);
    const producerPhotoUrl = (matchedProfile?.photoUrl || '').slice(0, 200000);
    const beatPrice = parseBeatPrice(beat.beatPrice);
    const starter = `Interested in "${beat.title}" (${beatPrice})`;

    await setDoc(chatRef, {
      chatId,
      beatId: beat.id.slice(0, 128),
      beatTitle: beat.title.slice(0, 140),
      beatPrice,
      beatMood: (beat.genre || 'Amapiano').slice(0, 60),
      beatCoverDataUrl: (beat.coverDataUrl || '').slice(0, 200000),
      buyerUid,
      buyerName: buyerProfile.displayName.slice(0, 60),
      buyerUsername: buyerProfile.username.slice(0, 32),
      buyerPhotoUrl: (buyerProfile.photoUrl || '').slice(0, 200000),
      producerUid: producerUid.slice(0, 128),
      producerName,
      producerUsername: producerUsername.slice(0, 32),
      producerPhotoUrl,
      lastMessage: starter.slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await setDoc(doc(db, 'chats', chatId, 'messages', msgId), {
      messageId: msgId,
      chatId,
      senderUid: buyerUid,
      senderName: buyerProfile.displayName.slice(0, 60),
      senderPhotoUrl: (buyerProfile.photoUrl || '').slice(0, 200000),
      text: `Hi ${producerName}! I want this beat: "${beat.title}" (${beatPrice}).`,
      createdAt: serverTimestamp(),
    });

    return {
      chatId,
      beatId: beat.id,
      beatTitle: beat.title,
      beatPrice,
      beatMood: beat.genre || 'Amapiano',
      beatCoverDataUrl: beat.coverDataUrl || '',
      buyerUid,
      buyerName: buyerProfile.displayName,
      buyerUsername: buyerProfile.username,
      buyerPhotoUrl: buyerProfile.photoUrl || '',
      producerUid,
      producerName,
      producerUsername,
      producerPhotoUrl,
      lastMessage: starter,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeBeatChatMessages(
  chatId: string,
  onMessages: (msgs: BeatChatMessage[]) => void,
): () => void {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: BeatChatMessage[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const ts = data.createdAt as {toMillis?: () => number} | undefined;
        return {
          messageId: d.id,
          chatId,
          senderUid: typeof data.senderUid === 'string' ? data.senderUid : '',
          senderName: typeof data.senderName === 'string' ? data.senderName : 'User',
          senderPhotoUrl: typeof data.senderPhotoUrl === 'string' ? data.senderPhotoUrl : '',
          text: typeof data.text === 'string' ? data.text : '',
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      onMessages(list);
    },
    () => {
      // ignore transient listener error
    },
  );
}

export async function sendBeatChatMessage(
  chatId: string,
  senderProfile: SocialProfile,
  text: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please login to send messages.');
  const trimmed = text.trim().slice(0, 1000);
  if (!trimmed) return;
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `chats/${chatId}/messages/${messageId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'chats', chatId, 'messages', messageId), {
      messageId,
      chatId,
      senderUid: user.uid,
      senderName: senderProfile.displayName.slice(0, 60),
      senderPhotoUrl: (senderProfile.photoUrl || '').slice(0, 200000),
      text: trimmed,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'chats', chatId), {
      lastMessage: trimmed.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyBeatChats(isOwner: boolean): Promise<BeatChatThread[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'chats';
  try {
    const queries = [
      getDocs(query(collection(db, 'chats'), where('buyerUid', '==', user.uid), limit(50))),
      getDocs(query(collection(db, 'chats'), where('producerUid', '==', user.uid), limit(50))),
    ];
    if (isOwner) {
      queries.push(
        getDocs(query(collection(db, 'chats'), where('producerUid', '==', OWNER_PROFILE_ID), limit(50))),
      );
    }
    const snaps = await Promise.all(queries);
    const map = new Map<string, BeatChatThread>();
    for (const snap of snaps) {
      snap.forEach((d) => {
        map.set(d.id, mapBeatChatDoc(d.id, d.data() as Record<string, unknown>));
      });
    }
    return Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}


