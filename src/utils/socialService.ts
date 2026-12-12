import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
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
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  OWNER_CANONICAL_PROFILE,
  OWNER_EMAIL,
  OWNER_PROFILE_ID,
  SEED_ARTIST_PROFILES,
  applyCanonicalFloors,
  resolveArtistProfileIdFromName,
  sanitizeUsername,
} from '../data/socialSeed';
import {OperationType, auth, db, googleProvider, handleFirestoreError} from '../firebase';
import type {FollowEdge, SocialProfile, Song, SongComment, SongStats} from '../types/music';

const LOCAL_PLAYS_KEY = 'aybullo_song_plays_v1';

export function getActorProfileId(user: User): string {
  if (user.email === OWNER_EMAIL && user.emailVerified) {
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

export async function signInWithGooglePopup(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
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
    const q = query(collection(db, 'songs'), limit(200));
    const snap = await getDocs(q);
    const map: Record<string, SongStats> = {};
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      map[docSnap.id] = {
        songId: docSnap.id,
        title: typeof d.title === 'string' ? d.title : '',
        artist: typeof d.artist === 'string' ? d.artist : '',
        artistProfileId: typeof d.artistProfileId === 'string' ? d.artistProfileId : OWNER_PROFILE_ID,
        plays: typeof d.plays === 'number' ? d.plays : 0,
        likesCount: typeof d.likesCount === 'number' ? d.likesCount : 0,
      };
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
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
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      nextSongPlays = 1;
    } else {
      const prevPlays = typeof songSnap.data().plays === 'number' ? songSnap.data().plays : 0;
      nextSongPlays = prevPlays + 1;
      await updateDoc(songRef, {
        plays: nextSongPlays,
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

export async function toggleSongLikeInFirestore(
  song: Song,
  uid: string,
  currentlyLoved: boolean,
): Promise<void> {
  const artistProfileId = resolveArtistProfileIdFromName(song.artist);
  const songRef = doc(db, 'songs', song.id);
  const likeRef = doc(db, 'songs', song.id, 'likes', uid);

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
        await setDoc(likeRef, {
          uid,
          songId: song.id,
          createdAt: serverTimestamp(),
        });
      }
      return;
    }

    const prevLikes = typeof songSnap.data().likesCount === 'number' ? songSnap.data().likesCount : 0;
    const nextLikes = currentlyLoved ? Math.max(0, prevLikes - 1) : prevLikes + 1;

    const batch = writeBatch(db);
    if (currentlyLoved) {
      batch.delete(likeRef);
    } else {
      batch.set(likeRef, {
        uid,
        songId: song.id,
        createdAt: serverTimestamp(),
      });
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
