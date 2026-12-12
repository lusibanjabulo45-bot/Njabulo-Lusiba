import {onAuthStateChanged, type User} from 'firebase/auth';
import {ArrowLeft, Bell, ChevronLeft, ChevronRight, Lock, Play, Plus, Search as SearchIcon, User as UserIcon} from 'lucide-react';
import {type FormEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AddSongModal} from './components/AddSongModal';
import {AuthModal} from './components/AuthModal';
import {BottomNav} from './components/BottomNav';
import {CommentsDrawer} from './components/CommentsDrawer';
import {CreatePlaylistModal} from './components/CreatePlaylistModal';
import {ArtistDetailView, ProfileView, VideoDetailView} from './components/DetailViews';
import {ElectricALogo} from './components/ElectricALogo';
import {LyricsDrawer} from './components/LyricsDrawer';
import {MakhedamaAlbumSection} from './components/MakhedamaAlbumSection';
import {NowPlayingView} from './components/NowPlayingView';
import {PlayerBar} from './components/PlayerBar';
import {PlaylistRow} from './components/PlaylistRow';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SearchView} from './components/SearchView';
import {EditProfileModal, FollowListModal} from './components/SocialModals';
import {SongRow} from './components/SongRow';
import {VerifiedBadge} from './components/VerifiedBadge';
import {VideosView} from './components/VideosView';
import {PINNED_SONG_IDS} from './data/pinnedSongs';
import {CATALOG_SEARCH_SONGS, CATALOG_VIDEOS, FEATURED_ARTISTS} from './data/searchableCatalog';
import {
  OWNER_EMAIL,
  OWNER_PROFILE_ID,
  SEED_ARTIST_PROFILES,
  formatCompactCount,
  isProfileVerified,
  mapArtistIdToProfileId,
} from './data/socialSeed';
import {auth} from './firebase';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import type {
  ArtistProfile,
  FollowEdge,
  NavTab,
  NewReleaseInfo,
  Playlist,
  RepeatMode,
  SocialProfile,
  Song,
  VideoItem,
} from './types/music';
import {
  ensureSeedArtists,
  ensureUserProfileOnAuth,
  fetchAllProfiles,
  fetchAllSongStats,
  fetchFollowList,
  fetchMyFollowingIds,
  getActorProfileId,
  loadLocalSongPlays,
  logoutFirebaseUser,
  recordSongPlayInFirestore,
  saveLocalSongPlays,
  signInWithGooglePopup,
  toggleFollowProfile,
  toggleSongLikeInFirestore,
  updateMyProfile,
} from './utils/socialService';
import {
  ensurePlaybackAudioSession,
  startBackgroundAudioKeepalive,
  stopBackgroundAudioKeepalive,
  syncMediaSessionMetadata,
  syncMediaSessionPlaybackState,
  syncMediaSessionPosition,
} from './utils/mediaSessionManager';
import {broadcastNewRelease, subscribePhoneNotifications} from './utils/notifications';
import {
  deleteOfflineAudio,
  getAllOfflineMetadata,
  getMergedSongList,
  getOfflineAudio,
  loadBeats,
  loadLatestRelease,
  loadLoveCounts,
  loadLovedSongIds,
  loadLyricsMap,
  loadPlaylists,
  loadSavedVolume,
  loadUserAddedSongs,
  loadVideos,
  saveAudioOffline,
  saveBeats,
  saveLatestReleaseLocal,
  saveLoveCounts,
  saveLovedSongIds,
  savePlaylists,
  saveSongLyrics,
  saveUserAddedSongs,
  saveVideos,
  saveVolumeLocal,
  triggerPhoneFileSave,
} from './utils/offlineStorage';

const DIRECT_AUDIO_EXT_RE = /\.(mp3|wav|m4a|ogg|aac|flac|opus|webm)(\?.*)?$/i;

const TAB_TITLES: Record<NavTab, string> = {
  home: 'Home',
  search: 'Search',
  music: 'Music',
  videos: 'Videos',
  profile: 'Profile',
};

const LIKED_PLAYLIST_ID = 'liked-songs-auto';

type MusicFilter = 'all' | 'downloaded' | 'pinned' | 'liked' | 'beats' | 'makhedama';

interface AppRouteState {
  tab: NavTab;
  musicFilter: MusicFilter;
  playlistId: string | null;
  artistId: string | null;
  videoId: string | null;
  makhedamaPageOpen: boolean;
  nowPlaying: boolean;
}

const ROOT_ROUTE: AppRouteState = {
  tab: 'home',
  musicFilter: 'all',
  playlistId: null,
  artistId: null,
  videoId: null,
  makhedamaPageOpen: false,
  nowPlaying: false,
};

function isSameRoute(a: AppRouteState, b: AppRouteState): boolean {
  return (
    a.tab === b.tab &&
    a.musicFilter === b.musicFilter &&
    a.playlistId === b.playlistId &&
    a.artistId === b.artistId &&
    a.videoId === b.videoId &&
    a.makhedamaPageOpen === b.makhedamaPageOpen &&
    a.nowPlaying === b.nowPlaying
  );
}

interface NoticeState {
  message: string;
  actionSong?: Song;
}

interface OnlineApiItem {
  id: string;
  title: string;
  artist: string;
  album?: string;
  link: string;
  externalUrl?: string;
  coverDataUrl?: string;
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [navStack, setNavStack] = useState<AppRouteState[]>([ROOT_ROUTE]);
  const navStackRef = useRef<AppRouteState[]>(navStack);
  navStackRef.current = navStack;

  const currentRoute = navStack[navStack.length - 1] ?? ROOT_ROUTE;
  const activeTab = currentRoute.tab;
  const musicFilter = currentRoute.musicFilter;
  const activePlaylistId = currentRoute.playlistId;
  const nowPlayingOpen = currentRoute.nowPlaying;

  const [addedSongs, setAddedSongs] = useState<Song[]>(() => loadUserAddedSongs());
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadPlaylists());
  const [lovedSongIds, setLovedSongIds] = useState<string[]>(() => loadLovedSongIds());
  const [loveCounts, setLoveCounts] = useState<Record<string, number>>(() => loadLoveCounts());
  const [playingPlaylistId, setPlayingPlaylistId] = useState<string | null>(null);
  const [latestRelease, setLatestRelease] = useState<NewReleaseInfo | null>(() => loadLatestRelease());

  const [beats, setBeats] = useState<Song[]>(() => loadBeats());
  const [videos, setVideos] = useState<VideoItem[]>(() => loadVideos());
  const [lyricsMap, setLyricsMap] = useState<Record<string, string>>(() => loadLyricsMap());
  const [offlineMeta, setOfflineMeta] = useState<
    Map<string, {sizeBytes: number; fileName: string; savedAt: number}>
  >(new Map());

  const [searchQuery, setSearchQuery] = useState('');
  const [onlineSongs, setOnlineSongs] = useState<Song[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [externalSongCache, setExternalSongCache] = useState<Song[]>([]);
  const [dynamicArtists, setDynamicArtists] = useState<ArtistProfile[]>([]);

  const [currentSongId, setCurrentSongId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState<number>(() => loadSavedVolume());
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');

  const [lyricsSongId, setLyricsSongId] = useState<string | null>(null);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [addModalMode, setAddModalMode] = useState<'song' | 'beat' | 'video'>('song');
  const [attachTargetSong, setAttachTargetSong] = useState<Song | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(
    typeof Notification !== 'undefined' && Notification.permission === 'granted',
  );

  // Firebase Social State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [currentProfile, setCurrentProfile] = useState<SocialProfile | null>(null);
  const [profilesMap, setProfilesMap] = useState<Record<string, SocialProfile>>(() => {
    const initial: Record<string, SocialProfile> = {};
    for (const p of SEED_ARTIST_PROFILES) {
      initial[p.uid] = p;
    }
    return initial;
  });
  const [myFollowingIds, setMyFollowingIds] = useState<Set<string>>(new Set());
  const [songPlaysMap, setSongPlaysMap] = useState<Record<string, number>>(() =>
    loadLocalSongPlays(),
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authPromptReason, setAuthPromptReason] = useState<string | undefined>(undefined);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [followListState, setFollowListState] = useState<{
    open: boolean;
    kind: 'followers' | 'following';
    profile: SocialProfile | null;
    items: FollowEdge[];
    loading: boolean;
  }>({
    open: false,
    kind: 'followers',
    profile: null,
    items: [],
    loading: false,
  });
  const [commentsSong, setCommentsSong] = useState<Song | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const backFallbackTimerRef = useRef<number | null>(null);

  const songs = useMemo(() => getMergedSongList(addedSongs, lyricsMap), [addedSongs, lyricsMap]);

  const allVideos = useMemo(() => {
    const existingIds = new Set(videos.map((v) => v.id));
    return [...videos, ...CATALOG_VIDEOS.filter((v) => !existingIds.has(v.id))];
  }, [videos]);

  const allPlayableTracks = useMemo(() => {
    const map = new Map<string, Song>();
    for (const item of [...songs, ...beats, ...CATALOG_SEARCH_SONGS, ...externalSongCache, ...onlineSongs]) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values());
  }, [songs, beats, externalSongCache, onlineSongs]);

  const allLibraryTracks = useMemo(() => [...songs, ...beats], [songs, beats]);

  const likedSongsIdSet = useMemo(() => new Set(lovedSongIds), [lovedSongIds]);

  const defaultLatestSong = useMemo(
    () => songs.find((s) => s.id === 'pinned-2') ?? songs[0] ?? null,
    [songs],
  );

  const activeLatestSong = useMemo(() => {
    if (latestRelease && latestRelease.kind === 'song') {
      const matched =
        songs.find((s) => s.id === latestRelease.id) ??
        songs.find((s) => s.title.toLowerCase() === latestRelease.title.toLowerCase());
      if (matched) return matched;
    }
    return defaultLatestSong;
  }, [defaultLatestSong, latestRelease, songs]);

  const protectedLatestSongId = activeLatestSong?.id;

  const likedSongsPlaylist = useMemo<Playlist>(
    () => ({
      id: LIKED_PLAYLIST_ID,
      name: 'Liked Songs',
      artist: 'AYBULLO',
      coverDataUrl: allPlayableTracks.find((s) => likedSongsIdSet.has(s.id) && s.coverDataUrl)
        ?.coverDataUrl,
      songIds: lovedSongIds,
      createdAt: 0,
    }),
    [allPlayableTracks, likedSongsIdSet, lovedSongIds],
  );

  const allPlaylists = useMemo(
    () => [likedSongsPlaylist, ...playlists],
    [likedSongsPlaylist, playlists],
  );

  // Navigation stack + Android Hardware Back button integration
  const navigateForward = useCallback(
    (updater: AppRouteState | ((current: AppRouteState) => AppRouteState)) => {
      const prevStack = navStackRef.current;
      const cur = prevStack[prevStack.length - 1] ?? ROOT_ROUTE;
      const next = typeof updater === 'function' ? updater(cur) : updater;
      if (isSameRoute(cur, next)) return;

      const updatedStack = [...prevStack, next];
      navStackRef.current = updatedStack;
      setNavStack(updatedStack);
      try {
        window.history.pushState({aybulloIdx: updatedStack.length - 1}, '');
      } catch {
        // ignore sandboxed history error
      }
    },
    [],
  );

  const replaceCurrentRoute = useCallback(
    (updater: AppRouteState | ((current: AppRouteState) => AppRouteState)) => {
      const prevStack = navStackRef.current;
      const cur = prevStack[prevStack.length - 1] ?? ROOT_ROUTE;
      const next = typeof updater === 'function' ? updater(cur) : updater;
      if (isSameRoute(cur, next)) return;

      const updatedStack = [...prevStack.slice(0, -1), next];
      navStackRef.current = updatedStack;
      setNavStack(updatedStack);
    },
    [],
  );

  const popRouteDirect = useCallback(() => {
    const prevStack = navStackRef.current;
    if (prevStack.length <= 1) return false;
    const updatedStack = prevStack.slice(0, -1);
    navStackRef.current = updatedStack;
    setNavStack(updatedStack);
    return true;
  }, []);

  useEffect(() => {
    try {
      window.history.replaceState({aybulloIdx: 0}, '');
    } catch {
      // ignore
    }

    const handlePopState = () => {
      if (backFallbackTimerRef.current) {
        window.clearTimeout(backFallbackTimerRef.current);
        backFallbackTimerRef.current = null;
      }

      setLyricsOpen(false);
      setAddModalOpen(false);
      setCreatePlaylistOpen(false);
      setAttachTargetSong(null);

      if (navStackRef.current.length > 1) {
        popRouteDirect();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (backFallbackTimerRef.current) {
        window.clearTimeout(backFallbackTimerRef.current);
      }
    };
  }, [popRouteDirect]);

  const handleGoBack = useCallback(() => {
    if (lyricsOpen) {
      setLyricsOpen(false);
      return;
    }
    if (addModalOpen) {
      setAddModalOpen(false);
      setAttachTargetSong(null);
      return;
    }
    if (createPlaylistOpen) {
      setCreatePlaylistOpen(false);
      return;
    }

    if (navStackRef.current.length > 1) {
      try {
        window.history.back();
      } catch {
        popRouteDirect();
        return;
      }
      // Fallback in case iframe environment suppresses popstate on history.back()
      if (backFallbackTimerRef.current) {
        window.clearTimeout(backFallbackTimerRef.current);
      }
      const stackLenBefore = navStackRef.current.length;
      backFallbackTimerRef.current = window.setTimeout(() => {
        if (navStackRef.current.length === stackLenBefore) {
          popRouteDirect();
        }
      }, 80);
      return;
    }

    if (searchQuery.trim().length > 0) {
      setSearchQuery('');
      return;
    }

    window.scrollTo({top: 0, behavior: 'smooth'});
  }, [addModalOpen, createPlaylistOpen, lyricsOpen, popRouteDirect, searchQuery]);

  const handleSelectBottomTab = useCallback(
    (tab: NavTab) => {
      setLyricsOpen(false);
      setAddModalOpen(false);
      setCreatePlaylistOpen(false);
      setAttachTargetSong(null);

      const targetRoute: AppRouteState = {
        ...ROOT_ROUTE,
        tab,
      };

      if (isSameRoute(navStackRef.current[navStackRef.current.length - 1] ?? ROOT_ROUTE, targetRoute)) {
        if (tab === 'home' && searchQuery) {
          setSearchQuery('');
        }
        window.scrollTo({top: 0, behavior: 'smooth'});
        return;
      }

      navigateForward(targetRoute);
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [navigateForward, searchQuery],
  );

  // Live + Submit Online Song Search
  const runOnlineSearch = useCallback(async (rawTerm: string) => {
    const trimmed = rawTerm.trim();
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
      searchAbortRef.current = null;
    }

    if (trimmed.length < 2 || !navigator.onLine) {
      setOnlineSongs([]);
      setIsSearchingOnline(false);
      return;
    }

    const controller = new AbortController();
    searchAbortRef.current = controller;
    setIsSearchingOnline(true);

    try {
      const resp = await fetch(`/api/search-online?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      });
      if (!resp.ok) {
        setOnlineSongs([]);
        return;
      }
      const data = (await resp.json()) as {results?: OnlineApiItem[]};
      const mapped: Song[] = (data.results ?? []).map((item) => ({
        id: item.id,
        title: item.title,
        artist: item.artist,
        link: item.link || item.externalUrl || '',
        pinned: false,
        coverDataUrl: item.coverDataUrl,
        addedAt: Date.now(),
        kind: 'song',
        isOnlineResult: true,
      }));
      setOnlineSongs(mapped);
    } catch (err) {
      if ((err as {name?: string})?.name !== 'AbortError') {
        setOnlineSongs([]);
      }
    } finally {
      if (searchAbortRef.current === controller) {
        setIsSearchingOnline(false);
      }
    }
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setOnlineSongs([]);
      setIsSearchingOnline(false);
      return;
    }
    const timer = window.setTimeout(() => {
      runOnlineSearch(trimmed);
    }, 220);
    return () => {
      window.clearTimeout(timer);
    };
  }, [runOnlineSearch, searchQuery]);

  const handleSearchInputChange = (value: string) => {
    setSearchQuery(value);
    if (
      value.trim().length > 0 &&
      (currentRoute.tab !== 'search' ||
        currentRoute.artistId !== null ||
        currentRoute.videoId !== null ||
        currentRoute.makhedamaPageOpen ||
        currentRoute.nowPlaying)
    ) {
      navigateForward({...ROOT_ROUTE, tab: 'search'});
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      currentRoute.tab !== 'search' ||
      currentRoute.artistId !== null ||
      currentRoute.videoId !== null ||
      currentRoute.makhedamaPageOpen ||
      currentRoute.nowPlaying
    ) {
      navigateForward({...ROOT_ROUTE, tab: 'search'});
    }
    runOnlineSearch(searchQuery);
  };

  // Filtered library & universal search results
  const filteredSongs = useMemo(() => {
    return songs.filter((s) => {
      if (musicFilter === 'downloaded' && !offlineMeta.has(s.id)) return false;
      if (musicFilter === 'pinned' && !s.pinned) return false;
      if (musicFilter === 'liked' && !likedSongsIdSet.has(s.id)) return false;
      return true;
    });
  }, [songs, musicFilter, offlineMeta, likedSongsIdSet]);

  const searchMatchedSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const searchablePool = [...songs, ...beats, ...CATALOG_SEARCH_SONGS];
    if (!q) return searchablePool.slice(0, 6);
    return searchablePool.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.link.toLowerCase().includes(q),
    );
  }, [songs, beats, searchQuery]);

  const searchMatchedVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allVideos;
    return allVideos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        (v.artist ?? 'aybullo').toLowerCase().includes(q) ||
        v.url.toLowerCase().includes(q),
    );
  }, [allVideos, searchQuery]);

  const searchMatchedPlaylists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allPlaylists;
    return allPlaylists.filter(
      (p) => p.name.toLowerCase().includes(q) || p.artist.toLowerCase().includes(q),
    );
  }, [allPlaylists, searchQuery]);

  const searchMatchedMakhedama = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return false;
    return (
      'makhedama'.includes(q) ||
      q.includes('makhedama') ||
      'aybullo'.includes(q) ||
      'upcoming'.includes(q) ||
      'album'.includes(q)
    );
  }, [searchQuery]);

  const verifiedArtistNames = useMemo(() => {
    const set = new Set<string>(['aybullo', 'aybullo -', "aybullo feat. nombuso"]);
    for (const profile of Object.values(profilesMap)) {
      if (isProfileVerified(profile)) {
        set.add(profile.displayName.toLowerCase());
      }
    }
    return set;
  }, [profilesMap]);

  const topArtistsByListeners = useMemo(() => {
    return Object.values(profilesMap)
      .filter((p) => p.isArtist || p.isOwner)
      .sort((a, b) => b.monthlyListeners - a.monthlyListeners)
      .slice(0, 6);
  }, [profilesMap]);

  const searchMatchedArtists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const baseArtists: ArtistProfile[] = FEATURED_ARTISTS.map((a) => {
      const pid = mapArtistIdToProfileId(a.id);
      const sp = profilesMap[pid];
      return sp
        ? {
            ...a,
            id: pid,
            name: sp.displayName,
            username: sp.username,
            bio: sp.bio || a.bio,
            imageUrl: sp.photoUrl || a.imageUrl,
            isOwner: sp.isOwner,
            followersCount: sp.followersCount,
            followingCount: sp.followingCount,
            monthlyListeners: sp.monthlyListeners,
            totalPlays: sp.totalPlays,
            songsCount: sp.songsCount,
          }
        : a;
    });

    const seenProfileIds = new Set(baseArtists.map((a) => mapArtistIdToProfileId(a.id)));
    const fanProfiles: ArtistProfile[] = Object.values(profilesMap)
      .filter((p) => !seenProfileIds.has(p.uid))
      .map((p) => ({
        id: p.uid,
        name: p.displayName,
        username: p.username,
        subtitle: p.isArtist ? 'Artist' : 'Fan Profile',
        bio: p.bio,
        imageUrl: p.photoUrl || undefined,
        keywords: [p.displayName.toLowerCase(), p.username.toLowerCase()],
        isOwner: p.isOwner,
        followersCount: p.followersCount,
        followingCount: p.followingCount,
        monthlyListeners: p.monthlyListeners,
        totalPlays: p.totalPlays,
        songsCount: p.songsCount,
      }));

    const combined = [...baseArtists, ...fanProfiles];
    if (!q) return combined;

    const matchedLocal = combined.filter(
      (artist) =>
        artist.name.toLowerCase().includes(q) ||
        (artist.username && artist.username.toLowerCase().includes(q)) ||
        artist.subtitle.toLowerCase().includes(q) ||
        artist.keywords.some((kw) => kw.includes(q) || q.includes(kw)),
    );

    const seenNames = new Set(matchedLocal.map((a) => a.name.toLowerCase()));
    const onlineArtistMatches: ArtistProfile[] = [];

    for (const song of onlineSongs) {
      const norm = song.artist.trim().toLowerCase();
      if (!norm || seenNames.has(norm)) continue;
      if (norm.includes(q) || q.includes(norm) || song.title.toLowerCase().includes(q)) {
        seenNames.add(norm);
        onlineArtistMatches.push({
          id: `artist-online-${encodeURIComponent(norm)}`,
          name: song.artist,
          subtitle: 'Online Artist',
          bio: `Songs and tracks by ${song.artist}.`,
          imageUrl: song.coverDataUrl,
          keywords: [norm],
        });
      }
    }

    return [...matchedLocal, ...onlineArtistMatches];
  }, [onlineSongs, profilesMap, searchQuery]);

  const openedPlaylist = useMemo(
    () => allPlaylists.find((p) => p.id === activePlaylistId) ?? null,
    [allPlaylists, activePlaylistId],
  );

  const openedPlaylistSongs = useMemo(() => {
    if (!openedPlaylist) return [];
    const byId = new Map(allPlayableTracks.map((s) => [s.id, s]));
    return openedPlaylist.songIds.map((id) => byId.get(id)).filter((s): s is Song => Boolean(s));
  }, [openedPlaylist, allPlayableTracks]);

  const openedArtist = useMemo(() => {
    if (!currentRoute.artistId) return null;
    const mappedId = mapArtistIdToProfileId(currentRoute.artistId);
    const sp = profilesMap[mappedId];
    const allArtists = [...FEATURED_ARTISTS, ...dynamicArtists];
    const matched = allArtists.find(
      (a) => a.id === currentRoute.artistId || mapArtistIdToProfileId(a.id) === mappedId,
    );
    if (matched) {
      return sp
        ? {
            ...matched,
            id: mappedId,
            name: sp.displayName,
            username: sp.username,
            bio: sp.bio || matched.bio,
            imageUrl: sp.photoUrl || matched.imageUrl,
            isOwner: sp.isOwner,
            followersCount: sp.followersCount,
            followingCount: sp.followingCount,
            monthlyListeners: sp.monthlyListeners,
            totalPlays: sp.totalPlays,
            songsCount: sp.songsCount,
          }
        : matched;
    }
    if (sp) {
      return {
        id: sp.uid,
        name: sp.displayName,
        username: sp.username,
        subtitle: sp.isOwner ? 'Official Owner' : sp.isArtist ? 'Artist' : 'Fan Profile',
        bio: sp.bio,
        imageUrl: sp.photoUrl || undefined,
        keywords: [sp.displayName.toLowerCase(), sp.username.toLowerCase()],
        isOwner: sp.isOwner,
        followersCount: sp.followersCount,
        followingCount: sp.followingCount,
        monthlyListeners: sp.monthlyListeners,
        totalPlays: sp.totalPlays,
        songsCount: sp.songsCount,
      };
    }
    return null;
  }, [currentRoute.artistId, dynamicArtists, profilesMap]);

  const openedArtistSongs = useMemo(() => {
    if (!openedArtist) return [];
    const targetName = openedArtist.name.toLowerCase();
    if (targetName === "bab'lusiba") {
      return [...songs, ...beats, ...CATALOG_SEARCH_SONGS].filter(
        (s) => s.pinned || s.artist.toLowerCase().includes('aybullo'),
      );
    }
    return allPlayableTracks.filter(
      (s) => s.artist.toLowerCase().includes(targetName) || s.title.toLowerCase().includes(targetName),
    );
  }, [allPlayableTracks, beats, openedArtist, songs]);

  const openedArtistVideos = useMemo(() => {
    if (!openedArtist) return [];
    const targetName = openedArtist.name.toLowerCase();
    return allVideos.filter(
      (v) =>
        (v.artist ?? 'aybullo').toLowerCase().includes(targetName) ||
        v.title.toLowerCase().includes(targetName),
    );
  }, [allVideos, openedArtist]);

  const openedVideo = useMemo(() => {
    if (!currentRoute.videoId) return null;
    return allVideos.find((v) => v.id === currentRoute.videoId) ?? null;
  }, [allVideos, currentRoute.videoId]);

  const currentSong = useMemo(
    () => allPlayableTracks.find((s) => s.id === currentSongId) ?? null,
    [allPlayableTracks, currentSongId],
  );

  const lyricsSong = useMemo(
    () => allPlayableTracks.find((s) => s.id === (lyricsSongId ?? currentSongId)) ?? null,
    [allPlayableTracks, lyricsSongId, currentSongId],
  );

  const currentCover = useMemo(() => {
    if (currentSong?.coverDataUrl) return currentSong.coverDataUrl;
    if (playingPlaylistId) {
      const pl = allPlaylists.find((p) => p.id === playingPlaylistId);
      if (pl?.coverDataUrl) return pl.coverDataUrl;
    }
    if (
      latestRelease &&
      currentSong &&
      latestRelease.title === currentSong.title &&
      latestRelease.coverDataUrl
    ) {
      return latestRelease.coverDataUrl;
    }
    return undefined;
  }, [currentSong, latestRelease, playingPlaylistId, allPlaylists]);

  const newDropTitle = latestRelease?.title ?? activeLatestSong?.title ?? 'Aybullo - Imali feat. Nombuso';
  const newDropArtist = latestRelease?.artist ?? activeLatestSong?.artist ?? 'Aybullo';
  const newDropCover = currentSong
    ? currentCover
    : (latestRelease?.coverDataUrl ?? activeLatestSong?.coverDataUrl);

  const showNotice = useCallback((message: string, actionSong?: Song) => {
    setNotice({message, actionSong});
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 6500);
  }, []);

  const refreshOfflineMetadata = useCallback(async () => {
    try {
      const meta = await getAllOfflineMetadata();
      setOfflineMeta(meta);
    } catch {
      // IndexedDB unavailable
    }
  }, []);

  const refreshSocialData = useCallback(async () => {
    try {
      const [allProfiles, allStats] = await Promise.all([
        fetchAllProfiles().catch(() => SEED_ARTIST_PROFILES),
        fetchAllSongStats().catch(() => ({})),
      ]);
      setProfilesMap((prev) => {
        const next = {...prev};
        for (const p of allProfiles) {
          next[p.uid] = p;
        }
        return next;
      });
      setSongPlaysMap((prev) => {
        const next = {...prev};
        for (const [sid, stat] of Object.entries(allStats)) {
          next[sid] = Math.max(next[sid] ?? 0, stat.plays || 0);
        }
        saveLocalSongPlays(next);
        return next;
      });
    } catch {
      // ignore offline social refresh errors
    }
  }, []);

  useEffect(() => {
    refreshOfflineMetadata();
    refreshSocialData();

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setCurrentProfile(null);
        setMyFollowingIds(new Set());
        return;
      }
      try {
        await ensureSeedArtists();
        const profile = await ensureUserProfileOnAuth(user);
        setCurrentProfile(profile);
        setProfilesMap((prev) => ({...prev, [profile.uid]: profile}));
        const followingSet = await fetchMyFollowingIds(getActorProfileId(user));
        setMyFollowingIds(followingSet);
        await refreshSocialData();
      } catch {
        // handled by handleFirestoreError logging
      }
    });

    return () => unsubAuth();
  }, [refreshOfflineMetadata, refreshSocialData]);

  useEffect(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      subscribePhoneNotifications(false).then((ok) => setNotificationsEnabled(ok));
    }

    if (!navigator.onLine) return;

    fetch('/api/releases/latest')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {release?: NewReleaseInfo | null} | null) => {
        if (data?.release) {
          setLatestRelease(data.release);
          saveLatestReleaseLocal(data.release);
        }
      })
      .catch(() => {});

    let evtSource: EventSource | null = null;
    try {
      evtSource = new EventSource('/api/releases/stream');
      evtSource.onmessage = (event) => {
        try {
          const release = JSON.parse(event.data) as NewReleaseInfo;
          if (release && release.title) {
            setLatestRelease(release);
            saveLatestReleaseLocal(release);
          }
        } catch {
          // ignore malformed SSE event
        }
      };
    } catch {
      // ignore SSE unsupported
    }

    return () => {
      evtSource?.close();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = volume;
      audio.muted = volume === 0;
    }
    saveVolumeLocal(volume);
  }, [volume]);

  useEffect(() => {
    const handleHardwareVolumeKey = (e: KeyboardEvent) => {
      if (e.key === 'AudioVolumeUp' || e.key === 'VolumeUp') {
        setVolume((prev) => Math.min(1, Number((prev + 0.08).toFixed(2))));
      } else if (e.key === 'AudioVolumeDown' || e.key === 'VolumeDown') {
        setVolume((prev) => Math.max(0, Number((prev - 0.08).toFixed(2))));
      } else if (e.key === 'AudioVolumeMute' || e.key === 'VolumeMute') {
        setVolume((prev) => (prev > 0 ? 0 : 0.7));
      }
    };
    window.addEventListener('keydown', handleHardwareVolumeKey);
    return () => window.removeEventListener('keydown', handleHardwareVolumeKey);
  }, []);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    setVolume(clamped);
    const audio = audioRef.current;
    if (audio) {
      audio.volume = clamped;
      audio.muted = clamped === 0;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
      if (searchAbortRef.current) {
        searchAbortRef.current.abort();
      }
    };
  }, []);

  const resolveDirectAudioUrl = useCallback(
    async (
      url: string,
    ): Promise<{kind: 'audio' | 'webpage'; audioUrl?: string; resolvedUrl?: string}> => {
      if (DIRECT_AUDIO_EXT_RE.test(url)) {
        return {kind: 'audio', audioUrl: url};
      }
      const resp = await fetch(`/api/resolve-audio?url=${encodeURIComponent(url)}`);
      if (!resp.ok) {
        throw new Error('Could not reach song link while online.');
      }
      const data = (await resp.json()) as {
        kind: 'audio' | 'webpage';
        audioUrl?: string;
        resolvedUrl?: string;
      };
      return data;
    },
    [],
  );

  const cacheExternalSongIfNeeded = useCallback((song: Song) => {
    if (song.isOnlineResult || song.id.startsWith('catalog-')) {
      setExternalSongCache((prev) => {
        if (prev.some((s) => s.id === song.id)) return prev;
        return [song, ...prev].slice(0, 40);
      });
    }
  }, []);

  const incrementSongPlayStats = useCallback((song: Song) => {
    setSongPlaysMap((prev) => {
      const next = {...prev, [song.id]: (prev[song.id] ?? 0) + 1};
      saveLocalSongPlays(next);
      return next;
    });
    recordSongPlayInFirestore(song)
      .then((res) => {
        if (res.songPlays > 0) {
          setSongPlaysMap((prev) => {
            const next = {...prev, [song.id]: Math.max(prev[song.id] ?? 0, res.songPlays)};
            saveLocalSongPlays(next);
            return next;
          });
        }
        if (typeof res.artistTotalPlays === 'number') {
          setProfilesMap((prev) => {
            const existing = prev[res.artistProfileId];
            if (!existing) return prev;
            return {
              ...prev,
              [res.artistProfileId]: {
                ...existing,
                totalPlays: Math.max(existing.totalPlays, res.artistTotalPlays!),
              },
            };
          });
        }
      })
      .catch(() => {});
  }, []);

  const playSong = useCallback(
    async (song: Song, playlistContextId: string | null = null) => {
      const audio = audioRef.current;
      if (!audio) return;

      cacheExternalSongIfNeeded(song);
      setPlayingPlaylistId(playlistContextId);

      const resolvedSongCover =
        song.coverDataUrl ??
        (playlistContextId
          ? allPlaylists.find((p) => p.id === playlistContextId)?.coverDataUrl
          : undefined) ??
        (latestRelease && latestRelease.title === song.title
          ? latestRelease.coverDataUrl
          : undefined);

      if (currentSongId === song.id && audio.src) {
        if (audio.paused) {
          startBackgroundAudioKeepalive();
          syncMediaSessionMetadata(song, resolvedSongCover);
          try {
            await audio.play();
            setIsPlaying(true);
            syncMediaSessionPlaybackState('playing');
            syncMediaSessionPosition(audio);
          } catch {
            stopBackgroundAudioKeepalive();
            showNotice('Tap PLAY again to start playback.');
          }
        } else {
          audio.pause();
          setIsPlaying(false);
          stopBackgroundAudioKeepalive();
          syncMediaSessionPlaybackState('paused');
          syncMediaSessionPosition(audio);
        }
        return;
      }

      // Count play whenever starting a track
      incrementSongPlayStats(song);

      // Lock in audio session & MediaSession immediately inside user gesture
      startBackgroundAudioKeepalive();
      syncMediaSessionMetadata(song, resolvedSongCover);
      syncMediaSessionPlaybackState('playing');

      setCurrentSongId(song.id);
      setIsLoadingAudio(true);
      setCurrentTime(0);
      setDuration(0);

      try {
        const offlineRecord = await getOfflineAudio(song.id).catch(() => null);
        if (offlineRecord) {
          if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = null;
          }
          const blobUrl = URL.createObjectURL(offlineRecord.blob);
          objectUrlRef.current = blobUrl;
          audio.src = blobUrl;
          audio.volume = volume;
          audio.load();
          await audio.play();
          setIsPlaying(true);
          syncMediaSessionMetadata(song, resolvedSongCover);
          syncMediaSessionPlaybackState('playing');
          syncMediaSessionPosition(audio);
          setIsLoadingAudio(false);
          return;
        }

        if (!navigator.onLine) {
          setIsPlaying(false);
          stopBackgroundAudioKeepalive();
          syncMediaSessionPlaybackState('paused');
          setIsLoadingAudio(false);
          showNotice(
            `Offline mode: "${song.title}" is not downloaded yet. Play a DOWNLOADED song or attach audio while online.`,
            song,
          );
          return;
        }

        if (!song.link) {
          setIsPlaying(false);
          stopBackgroundAudioKeepalive();
          syncMediaSessionPlaybackState('paused');
          setIsLoadingAudio(false);
          showNotice(`No audio file saved yet for "${song.title}". Tap 3 dots -> ATTACH FILE.`, song);
          return;
        }

        const resolved = await resolveDirectAudioUrl(song.link);
        if (resolved.kind === 'audio' && resolved.audioUrl) {
          if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = null;
          }
          const proxiedUrl = `/api/proxy-audio?url=${encodeURIComponent(resolved.audioUrl)}`;
          audio.src = proxiedUrl;
          audio.volume = volume;
          audio.load();
          await audio.play();
          setIsPlaying(true);
          syncMediaSessionMetadata(song, resolvedSongCover);
          syncMediaSessionPlaybackState('playing');
          syncMediaSessionPosition(audio);
        } else {
          setIsPlaying(false);
          stopBackgroundAudioKeepalive();
          syncMediaSessionPlaybackState('paused');
          showNotice(
            `"${song.title}" links to an external page. Tap 3 dots -> ATTACH FILE to save the audio on your phone.`,
            song,
          );
        }
      } catch {
        setIsPlaying(false);
        stopBackgroundAudioKeepalive();
        syncMediaSessionPlaybackState('paused');
        showNotice(
          `Unable to stream "${song.title}" directly. Tap 3 dots -> ATTACH FILE to save on your device.`,
          song,
        );
      } finally {
        setIsLoadingAudio(false);
      }
    },
    [allPlaylists, cacheExternalSongIfNeeded, currentSongId, latestRelease, resolveDirectAudioUrl, showNotice, volume],
  );

  const openSongView = useCallback(
    (song: Song, playlistContextId: string | null = null) => {
      playSong(song, playlistContextId);
      navigateForward((cur) => ({
        ...cur,
        nowPlaying: true,
      }));
    },
    [navigateForward, playSong],
  );

  const handleOpenAndPlayPlaylist = useCallback(
    (playlist: Playlist, autoPlay = true) => {
      navigateForward({
        ...ROOT_ROUTE,
        tab: 'music',
        playlistId: playlist.id,
      });
      if (autoPlay && playlist.songIds.length > 0) {
        const byId = new Map(allPlayableTracks.map((s) => [s.id, s]));
        const firstSong = playlist.songIds.map((id) => byId.get(id)).find(Boolean);
        if (firstSong) {
          playSong(firstSong, playlist.id);
        }
      }
    },
    [allPlayableTracks, navigateForward, playSong],
  );

  const handleOpenArtistDetail = useCallback(
    (artist: ArtistProfile) => {
      setDynamicArtists((prev) => {
        if (prev.some((a) => a.id === artist.id) || FEATURED_ARTISTS.some((a) => a.id === artist.id)) {
          return prev;
        }
        return [artist, ...prev];
      });
      navigateForward((cur) => ({
        ...cur,
        artistId: artist.id,
        videoId: null,
        makhedamaPageOpen: false,
        nowPlaying: false,
      }));
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [navigateForward],
  );

  const handleOpenVideoDetail = useCallback(
    (video: VideoItem) => {
      navigateForward((cur) => ({
        ...cur,
        videoId: video.id,
        artistId: null,
        makhedamaPageOpen: false,
        nowPlaying: false,
      }));
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [navigateForward],
  );

  const handleOpenMakhedamaPage = useCallback(() => {
    navigateForward((cur) => ({
      ...cur,
      makhedamaPageOpen: true,
      artistId: null,
      videoId: null,
      nowPlaying: false,
    }));
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, [navigateForward]);

  const activeQueue = useMemo(() => {
    if (playingPlaylistId) {
      const pl = allPlaylists.find((p) => p.id === playingPlaylistId);
      if (pl) {
        const byId = new Map(allPlayableTracks.map((s) => [s.id, s]));
        const plSongs = pl.songIds.map((id) => byId.get(id)).filter((s): s is Song => Boolean(s));
        if (plSongs.length > 0) return plSongs;
      }
    }
    if (currentSong?.isOnlineResult && onlineSongs.length > 0) {
      return onlineSongs;
    }
    if (currentSong?.kind === 'beat' && beats.length > 0) return beats;
    if (activeTab === 'music' && musicFilter === 'beats' && beats.length > 0 && !currentSong) {
      return beats;
    }
    return songs;
  }, [
    activeTab,
    allPlayableTracks,
    allPlaylists,
    beats,
    currentSong,
    musicFilter,
    onlineSongs,
    playingPlaylistId,
    songs,
  ]);

  const handleTogglePlay = useCallback(() => {
    if (currentSong) {
      playSong(currentSong, playingPlaylistId);
    } else if (latestRelease?.kind === 'playlist') {
      const targetPl = allPlaylists.find((p) => p.name === latestRelease.title);
      if (targetPl) {
        handleOpenAndPlayPlaylist(targetPl, true);
        return;
      }
      if (activeLatestSong) {
        playSong(activeLatestSong, null);
      } else if (activeQueue.length > 0) {
        playSong(activeQueue[0], null);
      }
    } else if (activeLatestSong) {
      playSong(activeLatestSong, null);
    } else if (activeQueue.length > 0) {
      playSong(activeQueue[0], null);
    }
  }, [
    activeLatestSong,
    activeQueue,
    allPlaylists,
    currentSong,
    handleOpenAndPlayPlaylist,
    latestRelease,
    playSong,
    playingPlaylistId,
  ]);

  const pickRandomSong = useCallback((queue: Song[], excludeId: string | null): Song => {
    if (queue.length <= 1) return queue[0];
    const candidates = excludeId ? queue.filter((s) => s.id !== excludeId) : queue;
    const pool = candidates.length > 0 ? candidates : queue;
    return pool[Math.floor(Math.random() * pool.length)];
  }, []);

  const handleNext = useCallback(() => {
    if (activeQueue.length === 0) return;
    if (repeatMode === 'shuffle') {
      playSong(pickRandomSong(activeQueue, currentSongId), playingPlaylistId);
      return;
    }
    if (!currentSongId) {
      playSong(activeQueue[0], playingPlaylistId);
      return;
    }
    const idx = activeQueue.findIndex((s) => s.id === currentSongId);
    const nextIdx = idx >= 0 ? (idx + 1) % activeQueue.length : 0;
    playSong(activeQueue[nextIdx], playingPlaylistId);
  }, [activeQueue, currentSongId, pickRandomSong, playSong, playingPlaylistId, repeatMode]);

  const handlePrevious = useCallback(() => {
    if (activeQueue.length === 0) return;
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      syncMediaSessionPosition(audio);
      return;
    }
    if (repeatMode === 'shuffle') {
      playSong(pickRandomSong(activeQueue, currentSongId), playingPlaylistId);
      return;
    }
    if (!currentSongId) {
      playSong(activeQueue[0], playingPlaylistId);
      return;
    }
    const idx = activeQueue.findIndex((s) => s.id === currentSongId);
    const prevIdx = idx > 0 ? idx - 1 : activeQueue.length - 1;
    playSong(activeQueue[prevIdx], playingPlaylistId);
  }, [activeQueue, currentSongId, pickRandomSong, playSong, playingPlaylistId, repeatMode]);

  const handleSeek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
    setCurrentTime(time);
    syncMediaSessionPosition(audio);
  }, []);

  const handleToggleRepeat = useCallback(() => {
    setRepeatMode((prev) => {
      const next: RepeatMode =
        prev === 'off'
          ? 'shuffle'
          : prev === 'shuffle'
            ? 'repeat-all'
            : prev === 'repeat-all'
              ? 'repeat-one'
              : 'off';
      const label =
        next === 'shuffle'
          ? 'Mode: Shuffle (Random)'
          : next === 'repeat-all'
            ? 'Mode: Repeat All'
            : next === 'repeat-one'
              ? 'Mode: Repeat One'
              : 'Mode: Off (Play in order)';
      showNotice(label);
      return next;
    });
  }, [showNotice]);

  const handleAudioEnded = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (repeatMode === 'repeat-one') {
      startBackgroundAudioKeepalive();
      audio.currentTime = 0;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          syncMediaSessionPlaybackState('playing');
          syncMediaSessionPosition(audio);
        })
        .catch(() => {
          setIsPlaying(false);
          stopBackgroundAudioKeepalive();
          syncMediaSessionPlaybackState('paused');
        });
      return;
    }

    if (activeQueue.length === 0) {
      setIsPlaying(false);
      stopBackgroundAudioKeepalive();
      syncMediaSessionPlaybackState('paused');
      return;
    }

    if (repeatMode === 'shuffle') {
      playSong(pickRandomSong(activeQueue, currentSongId), playingPlaylistId);
      return;
    }

    const idx = activeQueue.findIndex((s) => s.id === currentSongId);
    if (repeatMode === 'repeat-all') {
      const nextIdx = idx >= 0 ? (idx + 1) % activeQueue.length : 0;
      playSong(activeQueue[nextIdx], playingPlaylistId);
      return;
    }

    if (idx >= 0 && idx < activeQueue.length - 1) {
      playSong(activeQueue[idx + 1], playingPlaylistId);
    } else {
      setIsPlaying(false);
      stopBackgroundAudioKeepalive();
      syncMediaSessionPlaybackState('paused');
    }
  }, [activeQueue, currentSongId, pickRandomSong, playSong, playingPlaylistId, repeatMode]);

  useEffect(() => {
    ensurePlaybackAudioSession();

    const handleVisibility = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.visibilityState === 'visible') {
        const playingNow = !audio.paused && !audio.ended;
        setIsPlaying(playingNow);
        setCurrentTime(audio.currentTime || 0);
        setVolume(audio.muted ? 0 : audio.volume);
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
        }
        syncMediaSessionPlaybackState(playingNow ? 'playing' : 'paused');
        syncMediaSessionPosition(audio);
      } else if (!audio.paused && !audio.ended) {
        // Keep background audio session alive when screen locks or app goes to background
        startBackgroundAudioKeepalive();
        syncMediaSessionPlaybackState('playing');
        syncMediaSessionPosition(audio);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const mediaActionsRef = useRef({
    handleTogglePlay,
    handlePrevious,
    handleNext,
  });
  mediaActionsRef.current = {
    handleTogglePlay,
    handlePrevious,
    handleNext,
  };

  // Register MediaSession lock-screen & notification bar handlers once cleanly
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    const safeSetHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null,
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Ignore unsupported MediaSession action
      }
    };

    safeSetHandler('play', () => {
      const audio = audioRef.current;
      startBackgroundAudioKeepalive();
      if (audio && audio.src) {
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            syncMediaSessionPlaybackState('playing');
            syncMediaSessionPosition(audio);
          })
          .catch(() => {
            mediaActionsRef.current.handleTogglePlay();
          });
      } else {
        mediaActionsRef.current.handleTogglePlay();
      }
    });

    safeSetHandler('pause', () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        setIsPlaying(false);
        stopBackgroundAudioKeepalive();
        syncMediaSessionPlaybackState('paused');
        syncMediaSessionPosition(audio);
      }
    });

    safeSetHandler('previoustrack', () => {
      startBackgroundAudioKeepalive();
      mediaActionsRef.current.handlePrevious();
    });

    safeSetHandler('nexttrack', () => {
      startBackgroundAudioKeepalive();
      mediaActionsRef.current.handleNext();
    });

    safeSetHandler('seekbackward', (details) => {
      const audio = audioRef.current;
      if (!audio) return;
      const offset = details.seekOffset ?? 10;
      audio.currentTime = Math.max(0, audio.currentTime - offset);
      setCurrentTime(audio.currentTime);
      syncMediaSessionPosition(audio);
    });

    safeSetHandler('seekforward', (details) => {
      const audio = audioRef.current;
      if (!audio) return;
      const offset = details.seekOffset ?? 10;
      const maxDur = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + offset;
      audio.currentTime = Math.min(maxDur, audio.currentTime + offset);
      setCurrentTime(audio.currentTime);
      syncMediaSessionPosition(audio);
    });

    safeSetHandler('seekto', (details) => {
      const audio = audioRef.current;
      if (!audio || typeof details.seekTime !== 'number') return;
      audio.currentTime = details.seekTime;
      setCurrentTime(details.seekTime);
      syncMediaSessionPosition(audio);
    });
  }, []);

  // Sync MediaSession metadata (512x512 cover/A-logo, title, artist, album = AYBULLO) & playback state
  useEffect(() => {
    if (!currentSong) return;
    ensurePlaybackAudioSession();
    syncMediaSessionMetadata(currentSong, currentCover);
    syncMediaSessionPlaybackState(isPlaying ? 'playing' : 'paused');
    if (isPlaying) {
      startBackgroundAudioKeepalive();
    }
    syncMediaSessionPosition(audioRef.current);
  }, [currentCover, currentSong, isPlaying]);

  const handleEnableNotifications = async () => {
    const ok = await subscribePhoneNotifications(true);
    setNotificationsEnabled(ok);
    if (ok) {
      showNotice('Phone release notifications enabled.');
    } else {
      showNotice('Please allow notifications in browser/phone settings to receive new release alerts.');
    }
  };

  const handleDownloadSong = useCallback(
    async (song: Song) => {
      cacheExternalSongIfNeeded(song);
      const existing = await getOfflineAudio(song.id).catch(() => null);
      if (existing) {
        triggerPhoneFileSave(existing.blob, existing.fileName || `${song.title}.mp3`);
        showNotice(`"${song.title}" is already saved offline and exported to your phone Downloads.`);
        return;
      }

      if (!navigator.onLine) {
        showNotice(`Offline right now — use ATTACH FILE or download "${song.title}" while online.`, song);
        return;
      }

      if (!song.link) {
        setAttachTargetSong(song);
        setAddModalMode(song.kind === 'beat' ? 'beat' : 'song');
        setAddModalOpen(true);
        return;
      }

      setDownloadingIds((prev) => new Set(prev).add(song.id));
      try {
        const resolved = await resolveDirectAudioUrl(song.link);
        if (resolved.kind === 'audio' && resolved.audioUrl) {
          const proxyResp = await fetch(`/api/proxy-audio?url=${encodeURIComponent(resolved.audioUrl)}`);
          if (!proxyResp.ok) {
            throw new Error('Audio stream could not be downloaded.');
          }
          const blob = await proxyResp.blob();
          const safeName = `${song.title}.mp3`.replace(/[/\\?%*:|"<>]/g, '-');
          await saveAudioOffline(song.id, blob, safeName);
          await refreshOfflineMetadata();
          triggerPhoneFileSave(blob, safeName);
          showNotice(`DOWNLOADED: "${song.title}" saved on phone for offline & Airplane Mode playback.`);
        } else {
          setAttachTargetSong(song);
          setAddModalMode(song.kind === 'beat' ? 'beat' : 'song');
          setAddModalOpen(true);
          showNotice(
            `External link detected for "${song.title}". Choose the audio file on your phone to save it offline.`,
            song,
          );
        }
      } catch {
        setAttachTargetSong(song);
        setAddModalMode(song.kind === 'beat' ? 'beat' : 'song');
        setAddModalOpen(true);
        showNotice(
          `Could not auto-fetch audio from link. Choose the audio file on your phone to save "${song.title}" offline.`,
          song,
        );
      } finally {
        setDownloadingIds((prev) => {
          const next = new Set(prev);
          next.delete(song.id);
          return next;
        });
      }
    },
    [cacheExternalSongIfNeeded, refreshOfflineMetadata, resolveDirectAudioUrl, showNotice],
  );

  const handleDeleteSong = useCallback(
    async (song: Song) => {
      if (song.pinned || PINNED_SONG_IDS.has(song.id)) {
        showNotice("Cannot delete BAB'LUSIBA songs");
        return;
      }
      if (protectedLatestSongId && song.id === protectedLatestSongId) {
        showNotice("This is Aybullo's Latest - Only Aybullo can change it");
        return;
      }
      if (song.id.startsWith('catalog-') || song.isOnlineResult) {
        showNotice(`"${song.title}" is a catalog/online track.`);
        return;
      }

      if (song.kind === 'beat') {
        const nextBeats = beats.filter((b) => b.id !== song.id);
        setBeats(nextBeats);
        saveBeats(nextBeats);
      } else {
        const nextAdded = addedSongs.filter((s) => s.id !== song.id);
        setAddedSongs(nextAdded);
        saveUserAddedSongs(nextAdded);
      }

      await deleteOfflineAudio(song.id).catch(() => {});
      await refreshOfflineMetadata();

      if (currentSongId === song.id) {
        const audio = audioRef.current;
        if (audio) {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        }
        stopBackgroundAudioKeepalive();
        syncMediaSessionPlaybackState('paused');
        setCurrentSongId(null);
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
      }
      showNotice(`Removed "${song.title}".`);
    },
    [addedSongs, beats, currentSongId, protectedLatestSongId, refreshOfflineMetadata, showNotice],
  );

  const handleAddAudioItem = useCallback(
    async (payload: {
      kind: 'song' | 'beat';
      title: string;
      artist: string;
      link: string;
      lyrics: string;
      coverDataUrl?: string;
      file: File | null;
    }) => {
      const id = `user-${payload.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newItem: Song = {
        id,
        title: payload.title,
        artist: payload.artist,
        link: payload.link,
        pinned: false,
        coverDataUrl: payload.coverDataUrl,
        lyrics: payload.lyrics,
        addedAt: Date.now(),
        kind: payload.kind,
      };

      if (payload.kind === 'beat') {
        const nextBeats = [...beats, newItem];
        setBeats(nextBeats);
        saveBeats(nextBeats);
      } else {
        const nextAdded = [...addedSongs, newItem];
        setAddedSongs(nextAdded);
        saveUserAddedSongs(nextAdded);
      }

      if (payload.lyrics) {
        const nextLyrics = saveSongLyrics(id, payload.lyrics);
        setLyricsMap(nextLyrics);
      }

      if (payload.file) {
        await saveAudioOffline(id, payload.file, payload.file.name);
        await refreshOfflineMetadata();
      }

      if (payload.kind === 'song') {
        const release: NewReleaseInfo = {
          id,
          kind: 'song',
          title: newItem.title,
          artist: newItem.artist,
          coverDataUrl: newItem.coverDataUrl,
          createdAt: Date.now(),
        };
        setLatestRelease(release);
        saveLatestReleaseLocal(release);
        const {notificationText} = await broadcastNewRelease(release);
        setNotificationsEnabled(
          typeof Notification !== 'undefined' && Notification.permission === 'granted',
        );
        showNotice(`${notificationText} — Updated NEW DROP & sent notification.`);
      } else {
        showNotice(`Added "${newItem.title}".`);
      }
    },
    [addedSongs, beats, refreshOfflineMetadata, showNotice],
  );

  const handleCreatePlaylist = useCallback(
    async (payload: {name: string; artist: string; coverDataUrl?: string; songIds: string[]}) => {
      const filteredSongIds = protectedLatestSongId
        ? payload.songIds.filter((id) => id !== protectedLatestSongId)
        : payload.songIds;

      const newPlaylist: Playlist = {
        id: `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: payload.name,
        artist: payload.artist,
        coverDataUrl: payload.coverDataUrl,
        songIds: filteredSongIds,
        createdAt: Date.now(),
      };

      const nextPlaylists = [newPlaylist, ...playlists];
      setPlaylists(nextPlaylists);
      savePlaylists(nextPlaylists);

      const release: NewReleaseInfo = {
        id: newPlaylist.id,
        kind: 'playlist',
        title: newPlaylist.name,
        artist: newPlaylist.artist,
        coverDataUrl: newPlaylist.coverDataUrl,
        songCount: newPlaylist.songIds.length,
        createdAt: Date.now(),
      };
      setLatestRelease(release);
      saveLatestReleaseLocal(release);

      const {notificationText} = await broadcastNewRelease(release);
      setNotificationsEnabled(
        typeof Notification !== 'undefined' && Notification.permission === 'granted',
      );
      showNotice(`${notificationText} — Updated NEW DROP & sent notification.`);
    },
    [playlists, protectedLatestSongId, showNotice],
  );

  const openAuthModal = useCallback((reason?: string) => {
    setAuthPromptReason(reason);
    setAuthModalOpen(true);
  }, []);

  const handleGoogleQuickLogin = useCallback(async () => {
    try {
      await signInWithGooglePopup();
      showNotice('Signed in with Google!');
    } catch {
      openAuthModal('Sign in with Google or Email & Password.');
    }
  }, [openAuthModal, showNotice]);

  const handleLogout = useCallback(async () => {
    try {
      await logoutFirebaseUser();
      showNotice('Logged out of your account.');
    } catch {
      showNotice('Could not log out right now.');
    }
  }, [showNotice]);

  const handleSaveProfileUpdates = useCallback(
    async (updates: {
      displayName: string;
      username: string;
      bio: string;
      photoUrl: string;
    }) => {
      if (!currentProfile) return;
      const updated = await updateMyProfile(currentProfile.uid, updates);
      setCurrentProfile(updated);
      setProfilesMap((prev) => ({...prev, [updated.uid]: updated}));
      showNotice('Profile saved!');
    },
    [currentProfile, showNotice],
  );

  const handleOpenProfileById = useCallback(
    (profileId: string) => {
      const mappedId = mapArtistIdToProfileId(profileId);
      const sp = profilesMap[mappedId];
      if (sp) {
        setDynamicArtists((prev) => {
          if (prev.some((a) => a.id === mappedId) || FEATURED_ARTISTS.some((a) => mapArtistIdToProfileId(a.id) === mappedId)) {
            return prev;
          }
          return [
            {
              id: sp.uid,
              name: sp.displayName,
              username: sp.username,
              subtitle: sp.isOwner ? 'Official Owner' : sp.isArtist ? 'Artist' : 'Fan Profile',
              bio: sp.bio,
              imageUrl: sp.photoUrl || undefined,
              keywords: [sp.displayName.toLowerCase(), sp.username.toLowerCase()],
              isOwner: sp.isOwner,
              followersCount: sp.followersCount,
              followingCount: sp.followingCount,
              monthlyListeners: sp.monthlyListeners,
              totalPlays: sp.totalPlays,
              songsCount: sp.songsCount,
            },
            ...prev,
          ];
        });
      }
      navigateForward((cur) => ({
        ...cur,
        artistId: mappedId,
        videoId: null,
        makhedamaPageOpen: false,
        nowPlaying: false,
      }));
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [navigateForward, profilesMap],
  );

  const handleOpenFollowList = useCallback(
    async (targetProfile: SocialProfile, kind: 'followers' | 'following') => {
      setFollowListState({
        open: true,
        kind,
        profile: targetProfile,
        items: [],
        loading: true,
      });
      try {
        const items = await fetchFollowList(targetProfile.uid, kind);
        setFollowListState((prev) => ({...prev, items, loading: false}));
      } catch {
        setFollowListState((prev) => ({...prev, loading: false}));
      }
    },
    [],
  );

  const handleToggleFollowProfile = useCallback(
    async (targetProfile: SocialProfile) => {
      if (!firebaseUser || !currentProfile) {
        openAuthModal('Please login or sign up to follow artists and fans.');
        return;
      }
      if (followBusy) return;
      const isFollowingNow = myFollowingIds.has(targetProfile.uid);
      setFollowBusy(true);
      try {
        const res = await toggleFollowProfile(currentProfile, targetProfile, isFollowingNow);
        setMyFollowingIds((prev) => {
          const next = new Set(prev);
          if (res.followingNow) {
            next.add(targetProfile.uid);
          } else {
            next.delete(targetProfile.uid);
          }
          return next;
        });
        setCurrentProfile((prev) =>
          prev ? {...prev, followingCount: res.updatedActorFollowingCount} : prev,
        );
        setProfilesMap((prev) => ({
          ...prev,
          [currentProfile.uid]: prev[currentProfile.uid]
            ? {...prev[currentProfile.uid], followingCount: res.updatedActorFollowingCount}
            : {...currentProfile, followingCount: res.updatedActorFollowingCount},
          [targetProfile.uid]: {
            ...targetProfile,
            followersCount: res.updatedTargetFollowersCount,
          },
        }));
        showNotice(
          res.followingNow
            ? `Following ${targetProfile.displayName}!`
            : `Unfollowed ${targetProfile.displayName}.`,
        );
      } catch {
        showNotice('Could not update follow status. Try again.');
      } finally {
        setFollowBusy(false);
      }
    },
    [currentProfile, firebaseUser, followBusy, myFollowingIds, openAuthModal, showNotice],
  );

  const handleToggleLove = useCallback(
    (song: Song) => {
      if (!firebaseUser) {
        openAuthModal('Please login or sign up to love songs.');
        return;
      }
      cacheExternalSongIfNeeded(song);
      const alreadyLoved = lovedSongIds.includes(song.id);
      const nextLoved = alreadyLoved
        ? lovedSongIds.filter((id) => id !== song.id)
        : [song.id, ...lovedSongIds];
      setLovedSongIds(nextLoved);
      saveLovedSongIds(nextLoved);

      const prevCount = loveCounts[song.id] ?? (alreadyLoved ? 1 : 0);
      const nextCount = alreadyLoved ? Math.max(0, prevCount - 1) : prevCount + 1;
      const nextCounts = {...loveCounts, [song.id]: nextCount};
      setLoveCounts(nextCounts);
      saveLoveCounts(nextCounts);

      toggleSongLikeInFirestore(song, firebaseUser.uid, alreadyLoved).catch(() => {});

      showNotice(
        alreadyLoved
          ? `Removed "${song.title}" from Liked Songs.`
          : `Loved "${song.title}" — Added to Liked Songs.`,
      );
    },
    [cacheExternalSongIfNeeded, firebaseUser, loveCounts, lovedSongIds, openAuthModal, showNotice],
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      if (playlistId === LIKED_PLAYLIST_ID) {
        showNotice('Liked Songs updates automatically when you love or unlike songs.');
        return;
      }
      const next = playlists.filter((p) => p.id !== playlistId);
      setPlaylists(next);
      savePlaylists(next);
      if (activePlaylistId === playlistId) {
        replaceCurrentRoute((cur) => ({...cur, playlistId: null}));
      }
      if (playingPlaylistId === playlistId) {
        setPlayingPlaylistId(null);
      }
      showNotice('Playlist deleted.');
    },
    [activePlaylistId, playingPlaylistId, playlists, replaceCurrentRoute, showNotice],
  );

  const handleAddVideoItem = useCallback(
    (payload: {title: string; url: string}) => {
      const next: VideoItem[] = [
        {
          id: `video-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: payload.title,
          artist: 'AYBULLO',
          url: payload.url,
          addedAt: Date.now(),
        },
        ...videos,
      ];
      setVideos(next);
      saveVideos(next);
      showNotice(`Added video "${payload.title}".`);
    },
    [showNotice, videos],
  );

  const handleDeleteVideo = useCallback(
    (id: string) => {
      const next = videos.filter((v) => v.id !== id);
      setVideos(next);
      saveVideos(next);
      if (currentRoute.videoId === id) {
        handleGoBack();
      }
      showNotice('Removed video link.');
    },
    [currentRoute.videoId, handleGoBack, showNotice, videos],
  );

  const handleAttachFileToSong = useCallback(
    async (song: Song, file: File) => {
      cacheExternalSongIfNeeded(song);
      await saveAudioOffline(song.id, file, file.name);
      await refreshOfflineMetadata();
      showNotice(`DOWNLOADED: "${song.title}" is saved offline and plays without internet.`);
    },
    [cacheExternalSongIfNeeded, refreshOfflineMetadata, showNotice],
  );

  const handleSaveLyrics = useCallback(
    (songId: string, lyrics: string) => {
      const next = saveSongLyrics(songId, lyrics);
      setLyricsMap(next);
      showNotice('Lyrics saved offline on device.');
    },
    [showNotice],
  );

  const handleLockedTrackTap = useCallback(
    (daysLeft: number) => {
      showNotice(`Coming Soon - MAKHEDAMA - Only ${daysLeft} days to release`);
    },
    [showNotice],
  );

  const handleMakhedamaReleased = useCallback(async () => {
    const release: NewReleaseInfo = {
      id: 'makhedama-album-release',
      kind: 'playlist',
      title: 'MAKHEDAMA',
      artist: 'AYBULLO',
      songCount: 18,
      notificationText: 'MAKHEDAMA IS OUT NOW!',
      createdAt: Date.now(),
    };
    setLatestRelease(release);
    saveLatestReleaseLocal(release);
    showNotice('MAKHEDAMA IS OUT NOW!');
    await broadcastNewRelease(release);
    setNotificationsEnabled(
      typeof Notification !== 'undefined' && Notification.permission === 'granted',
    );
  }, [showNotice]);

  const openAddModalForCurrentTab = () => {
    setAttachTargetSong(null);
    if (activeTab === 'videos') {
      setAddModalMode('video');
    } else if (activeTab === 'music' && musicFilter === 'beats') {
      setAddModalMode('beat');
    } else {
      setAddModalMode('song');
    }
    setAddModalOpen(true);
  };

  const handleAttachTarget = (target: Song) => {
    if (target.id === protectedLatestSongId) {
      showNotice("This is Aybullo's Latest - Fans can only PLAY it");
      return;
    }
    setAttachTargetSong(target);
    setAddModalMode(target.kind === 'beat' ? 'beat' : 'song');
    setAddModalOpen(true);
  };

  const handleOpenSongLyrics = (target: Song) => {
    cacheExternalSongIfNeeded(target);
    setLyricsSongId(target.id);
    setLyricsOpen(true);
  };

  const isDetailSubpage =
    Boolean(openedArtist) || Boolean(openedVideo) || currentRoute.makhedamaPageOpen;

  const showPlayerBar =
    Boolean(currentSong) || (activeTab === 'music' && !isDetailSubpage);

  const headerTitle = openedArtist
    ? openedArtist.name
    : openedVideo
      ? 'Video'
      : currentRoute.makhedamaPageOpen
        ? 'MAKHEDAMA'
        : activeTab === 'music' && openedPlaylist
          ? openedPlaylist.name
          : TAB_TITLES[activeTab];

  const renderRowsList = (items: Song[], playlistContextId: string | null = null) => (
    <div>
      {items.length === 0 ? (
        <div className="rounded-xl border border-white/15 bg-[#0B0B0B] p-6 text-center">
          <p className="text-sm font-bold text-white">
            {musicFilter === 'downloaded'
              ? 'No downloaded songs on device yet. Tap 3 dots on any song -> DOWNLOAD.'
              : 'No songs in this list.'}
          </p>
          {musicFilter !== 'all' && (
            <button
              type="button"
              onClick={() => replaceCurrentRoute((cur) => ({...cur, musicFilter: 'all'}))}
              className="mt-3 min-h-[40px] rounded-lg bg-[#F5BE3F] px-4 py-1.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
            >
              SHOW ALL SONGS
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          {items.map((song, index) => {
            const isLoved = likedSongsIdSet.has(song.id);
            const loveCount = loveCounts[song.id] ?? (isLoved ? 1 : 0);
            const isProtectedLatest = song.id === protectedLatestSongId;
            return (
              <SongRow
                key={song.id}
                song={song}
                index={index}
                isActive={currentSongId === song.id}
                isPlaying={isPlaying}
                isDownloading={downloadingIds.has(song.id)}
                isLoved={isLoved}
                loveCount={loveCount}
                playCount={songPlaysMap[song.id] ?? 0}
                artistVerified={verifiedArtistNames.has(song.artist.toLowerCase())}
                isLatestDrop={isProtectedLatest}
                offlineInfo={offlineMeta.get(song.id)}
                onPlay={(target) => playSong(target, playlistContextId)}
                onToggleLove={handleToggleLove}
                onDownload={handleDownloadSong}
                onAttachFile={handleAttachTarget}
                onOpenLyrics={handleOpenSongLyrics}
                onOpenComments={(target) => setCommentsSong(target)}
                onDelete={handleDeleteSong}
              />
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className={`min-h-screen bg-black text-white ${showPlayerBar ? 'pb-72 sm:pb-64' : 'pb-36'}`}>
      {/* Persistent audio element for background & lock-screen playback + single unified volume */}
      <audio
        ref={audioRef}
        preload="auto"
        playsInline
        onVolumeChange={(e) => {
          const el = e.currentTarget;
          const nextVol = el.muted ? 0 : el.volume;
          setVolume(nextVol);
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setCurrentTime(el.currentTime);
          syncMediaSessionPosition(el);
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (Number.isFinite(el.duration)) {
            setDuration(el.duration);
          }
          syncMediaSessionPosition(el);
        }}
        onPlaying={(e) => {
          const el = e.currentTarget;
          setIsPlaying(true);
          setIsLoadingAudio(false);
          startBackgroundAudioKeepalive();
          if (currentSong) {
            syncMediaSessionMetadata(currentSong, currentCover);
          }
          syncMediaSessionPlaybackState('playing');
          syncMediaSessionPosition(el);
        }}
        onSeeked={(e) => {
          syncMediaSessionPosition(e.currentTarget);
        }}
        onPlay={() => {
          setIsPlaying(true);
          startBackgroundAudioKeepalive();
          syncMediaSessionPlaybackState('playing');
        }}
        onPause={() => {
          setIsPlaying(false);
          syncMediaSessionPlaybackState('paused');
        }}
        onEnded={handleAudioEnded}
        onError={() => {
          setIsPlaying(false);
          setIsLoadingAudio(false);
          stopBackgroundAudioKeepalive();
          syncMediaSessionPlaybackState('paused');
        }}
      />

      {/* Top Header: Back arrow ALWAYS visible top-left on EVERY page + Title + Add button */}
      <header className="sticky top-0 z-30 h-[58px] bg-black/95 px-4 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-xl items-center justify-between gap-2">
          <div className="flex min-w-[84px] items-center gap-1.5">
            <button
              type="button"
              onClick={handleGoBack}
              aria-label="Go back"
              title="Back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#0D0D0D] text-white transition hover:border-[#F5BE3F] hover:text-[#F5BE3F] active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.4} />
            </button>

            {!notificationsEnabled && typeof Notification !== 'undefined' && (
              <button
                type="button"
                onClick={handleEnableNotifications}
                aria-label="Enable release notifications"
                className="flex h-9 items-center gap-1 rounded-lg border border-[#F5BE3F]/60 bg-black px-2 py-1 text-[10px] font-bold text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
              >
                <Bell className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">NOTIFY</span>
              </button>
            )}
          </div>

          <span className="truncate text-[15px] font-semibold tracking-wide text-white">
            {headerTitle}
          </span>

          <div className="flex min-w-[84px] items-center justify-end gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={openAddModalForCurrentTab}
              aria-label="Add new song, beat, or video"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5C143] text-black gold-btn-glow transition hover:bg-[#FFD05B] active:scale-95"
            >
              <Plus className="h-5 w-5" strokeWidth={2.6} />
            </button>
          </div>
        </div>
      </header>

      {/* Persistent Search Bar ALWAYS on top, searches ALL + Online live & on submit */}
      <div className="sticky top-[58px] z-30 border-b border-white/10 bg-black/95 px-4 pb-3 pt-1 backdrop-blur-md">
        <form onSubmit={handleSearchSubmit} className="mx-auto max-w-xl">
          <label htmlFor="aybullo-universal-search" className="sr-only">
            Search AYBULLO songs, videos, artists, Makhedama, Luxury Lifestyle, or any song online
          </label>
          <div className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#0B0B0B] pl-3 pr-1.5 focus-within:border-[#F5BE3F]">
            <SearchIcon className="h-4 w-4 shrink-0 text-[#F5BE3F]" />
            <input
              id="aybullo-universal-search"
              type="search"
              value={searchQuery}
              onFocus={() => {
                if (activeTab === 'search') return;
                if (searchQuery.trim().length > 0) {
                  navigateForward({...ROOT_ROUTE, tab: 'search'});
                }
              }}
              onChange={(e) => handleSearchInputChange(e.target.value)}
              placeholder="Search Makhedama, Luxury Lifestyle, videos, or any song..."
              className="min-h-[42px] w-full bg-transparent text-sm text-white placeholder-white/45 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setOnlineSongs([]);
                }}
                className="shrink-0 px-2 py-1 text-[11px] font-bold tracking-wider text-white/70 hover:text-white"
              >
                CLEAR
              </button>
            )}
            <button
              type="submit"
              className="min-h-[34px] shrink-0 rounded-lg bg-[#F5C143] px-3 py-1 text-[11px] font-extrabold tracking-wider text-black transition hover:bg-[#FFD05B]"
            >
              SEARCH
            </button>
          </div>
        </form>
      </div>

      {/* Floating Notice Banner above everything (including Now Playing) */}
      {notice && (
        <div className="fixed top-[120px] left-4 right-4 z-[60] mx-auto max-w-xl">
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5BE3F] bg-[#14110A]/95 px-4 py-3 backdrop-blur-md gold-glow shadow-2xl"
          >
            <p className="text-sm font-bold text-[#F5BE3F]">{notice.message}</p>
            <div className="flex items-center gap-2">
              {notice.actionSong && (
                <button
                  type="button"
                  onClick={() => handleAttachTarget(notice.actionSong!)}
                  className="min-h-[38px] whitespace-nowrap rounded-lg bg-[#F5BE3F] px-3.5 py-1.5 text-xs font-extrabold tracking-wider text-black"
                >
                  ATTACH FILE
                </button>
              )}
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="min-h-[38px] whitespace-nowrap rounded-lg border border-[#F5BE3F]/70 bg-black px-3 py-1.5 text-xs font-bold text-[#F5BE3F]"
              >
                DISMISS
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-xl px-4 pt-3">
        {/* Offline / Airplane Mode banner */}
        {!isOnline && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-[#F5BE3F] bg-[#14110A] px-4 py-3 text-xs font-bold tracking-wide text-[#F5BE3F]"
          >
            OFFLINE MODE — Downloaded songs play without internet or mobile data.
          </div>
        )}

        {/* DETAIL OVERLAY ROUTES: Artist / Video / MAKHEDAMA */}
        {openedArtist ? (
          (() => {
            const targetPid = mapArtistIdToProfileId(openedArtist.id);
            const resolvedProfile: SocialProfile = profilesMap[targetPid] ?? {
              uid: targetPid,
              displayName: openedArtist.name,
              username:
                openedArtist.username ||
                openedArtist.name.toLowerCase().replace(/[^a-z0-9]/g, '') ||
                'artist',
              bio: openedArtist.bio,
              photoUrl: openedArtist.imageUrl || '',
              isOwner: Boolean(openedArtist.isOwner),
              isArtist: true,
              followersCount: openedArtist.followersCount ?? 0,
              followingCount: openedArtist.followingCount ?? 0,
              monthlyListeners: openedArtist.monthlyListeners ?? 0,
              totalPlays: openedArtist.totalPlays ?? 0,
              songsCount: openedArtist.songsCount ?? openedArtistSongs.length,
            };
            const isOwnProfile = Boolean(currentProfile && currentProfile.uid === resolvedProfile.uid);
            return (
              <ArtistDetailView
                artist={openedArtist}
                socialProfile={resolvedProfile}
                songs={openedArtistSongs}
                videos={openedArtistVideos}
                currentSongId={currentSongId}
                isPlaying={isPlaying}
                downloadingIds={downloadingIds}
                likedSongsIdSet={likedSongsIdSet}
                loveCounts={loveCounts}
                songPlaysMap={songPlaysMap}
                isFollowing={myFollowingIds.has(resolvedProfile.uid)}
                followBusy={followBusy}
                isOwnProfile={isOwnProfile}
                protectedLatestSongId={protectedLatestSongId}
                offlineMeta={offlineMeta}
                onToggleFollow={() => handleToggleFollowProfile(resolvedProfile)}
                onOpenEditProfile={() => setEditProfileOpen(true)}
                onOpenFollowList={(kind) => handleOpenFollowList(resolvedProfile, kind)}
                onPlaySong={(song) => openSongView(song, null)}
                onToggleLove={handleToggleLove}
                onDownload={handleDownloadSong}
                onAttachFile={handleAttachTarget}
                onOpenLyrics={handleOpenSongLyrics}
                onOpenComments={(target) => setCommentsSong(target)}
                onDeleteSong={handleDeleteSong}
                onOpenVideo={handleOpenVideoDetail}
                onOpenMakhedama={handleOpenMakhedamaPage}
              />
            );
          })()
        ) : openedVideo ? (
          <VideoDetailView video={openedVideo} />
        ) : currentRoute.makhedamaPageOpen ? (
          <div>
            <MakhedamaAlbumSection
              onLockedTrackTap={handleLockedTrackTap}
              onAlbumReleased={handleMakhedamaReleased}
            />
            <div aria-hidden="true" className="h-16" />
          </div>
        ) : (
          <>
            {/* HOME PAGE */}
            {activeTab === 'home' && (
              <div>
                <div className="mb-5 text-center">
                  <h1 className="gold-title-gradient font-display text-[44px] font-extrabold leading-none tracking-[0.06em] sm:text-6xl">
                    AYBULLO
                  </h1>
                  <p className="mt-2.5 text-[11px] font-medium tracking-[0.38em] text-white/80">
                    AMAPIANO · MZANSI
                  </p>
                </div>

                {/* Big Dark NEW DROP Card */}
                <section
                  aria-label="New Drop"
                  onClick={() => navigateForward((cur) => ({...cur, nowPlaying: true}))}
                  className="flex min-h-[290px] cursor-pointer flex-col justify-between gap-4 rounded-[24px] border border-white/[0.05] bg-[#101010] p-5 transition hover:border-[#F5BE3F]/35 sm:min-h-[320px]"
                >
                  <div className="flex flex-1 items-center justify-center pt-1">
                    <div className="flex h-40 w-40 items-center justify-center overflow-hidden rounded-2xl border border-[#00D4FF]/25 bg-black shadow-[0_0_28px_rgba(0,212,255,0.22)] sm:h-44 sm:w-44">
                      {newDropCover ? (
                        <img
                          src={newDropCover}
                          alt={currentSong?.title ?? latestRelease?.title ?? 'NEW DROP cover'}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ElectricALogo className="h-full w-full" />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#00D4FF]/25 bg-black shadow-lg">
                      {newDropCover ? (
                        <img
                          src={newDropCover}
                          alt={currentSong?.title ?? latestRelease?.title ?? 'NEW DROP cover'}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ElectricALogo compact className="h-full w-full" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#E68A1E]">
                        <span>NEW DROP</span>
                        <Lock
                          className="h-3 w-3 text-[#F5BE3F]"
                          strokeWidth={2.5}
                          aria-label="Protected Latest Drop"
                        />
                      </p>
                      <h2 className="mt-0.5 truncate text-[22px] font-extrabold leading-[1.15] tracking-tight text-white sm:text-[26px]">
                        {newDropTitle}
                      </h2>
                      <p className="mt-1 truncate text-xs font-semibold text-white/70">
                        {newDropArtist}
                        {latestRelease?.kind === 'playlist' && latestRelease.songCount
                          ? ` · ${latestRelease.songCount} songs`
                          : ''}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Full-width gold PLAY NOW pill button */}
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-[#F5C143] px-6 py-3.5 text-sm font-extrabold tracking-wider text-black transition hover:bg-[#FFD05B] active:scale-[0.99]"
                >
                  <Play className="h-4 w-4 text-black" strokeWidth={2.5} />
                  <span>{isPlaying ? 'PAUSE' : 'PLAY NOW'}</span>
                </button>

                {/* Latest / All music header */}
                <div className="mt-7 mb-3 flex items-baseline justify-between">
                  <h2 className="text-2xl font-extrabold tracking-tight text-white">Latest</h2>
                  <button
                    type="button"
                    onClick={() => navigateForward({...ROOT_ROUTE, tab: 'music'})}
                    className="text-sm font-bold text-[#F5C143] transition hover:text-[#FFD05B]"
                  >
                    All music
                  </button>
                </div>

                {/* 5 Pinned Songs + Added Songs in clean ROW style */}
                {renderRowsList(songs)}

                {/* Top Artists by Monthly Listeners */}
                {topArtistsByListeners.length > 0 && (
                  <section aria-label="Top Artists" className="mt-8">
                    <div className="mb-3 flex items-baseline justify-between">
                      <h2 className="text-xl font-extrabold tracking-tight text-white">
                        Top Artists
                      </h2>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#F5BE3F]">
                        By Monthly Listeners
                      </span>
                    </div>

                    <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-[#0B0B0B] px-3">
                      {topArtistsByListeners.map((artistProfile, rankIdx) => {
                        const verified = isProfileVerified(artistProfile);
                        return (
                          <button
                            key={artistProfile.uid}
                            type="button"
                            onClick={() => handleOpenProfileById(artistProfile.uid)}
                            className="flex min-h-[64px] w-full items-center gap-3 py-2.5 text-left transition hover:bg-white/[0.03]"
                          >
                            <span className="w-5 shrink-0 font-mono-tabular text-xs font-extrabold text-[#F5BE3F]">
                              #{rankIdx + 1}
                            </span>
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#F5BE3F]/45 bg-black">
                              {artistProfile.photoUrl ? (
                                <img
                                  src={artistProfile.photoUrl}
                                  alt={artistProfile.displayName}
                                  className="h-full w-full object-cover object-top"
                                />
                              ) : (
                                <UserIcon className="h-5 w-5 text-[#F5BE3F]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-1.5 truncate text-sm font-extrabold text-white">
                                <span className="truncate">{artistProfile.displayName}</span>
                                {verified && <VerifiedBadge size="xs" />}
                              </p>
                              <p className="truncate text-xs text-white/65">
                                <span className="font-mono-tabular font-bold text-[#F5BE3F]">
                                  {formatCompactCount(artistProfile.monthlyListeners)}
                                </span>{' '}
                                monthly listeners · {formatCompactCount(artistProfile.totalPlays)} plays
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-white/45" />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Upcoming Album: MAKHEDAMA Teaser & Live Countdown */}
                <MakhedamaAlbumSection
                  onLockedTrackTap={handleLockedTrackTap}
                  onAlbumReleased={handleMakhedamaReleased}
                />
                <div aria-hidden="true" className="h-16" />
              </div>
            )}

            {/* SEARCH PAGE — Live + Universal + Online Songs */}
            {activeTab === 'search' && (
              <SearchView
                query={searchQuery}
                isSearchingOnline={isSearchingOnline}
                isOnline={isOnline}
                matchedSongs={searchMatchedSongs}
                matchedVideos={searchMatchedVideos}
                matchedArtists={searchMatchedArtists}
                matchedPlaylists={searchMatchedPlaylists}
                matchedMakhedama={searchMatchedMakhedama}
                onlineSongs={onlineSongs}
                currentSongId={currentSongId}
                isPlaying={isPlaying}
                downloadingIds={downloadingIds}
                likedSongsIdSet={likedSongsIdSet}
                loveCounts={loveCounts}
                songPlaysMap={songPlaysMap}
                verifiedArtistNames={verifiedArtistNames}
                protectedLatestSongId={protectedLatestSongId}
                offlineMeta={offlineMeta}
                onQuickQuery={(word) => {
                  setSearchQuery(word);
                  runOnlineSearch(word);
                }}
                onPlaySong={(song) => openSongView(song, null)}
                onToggleLove={handleToggleLove}
                onDownload={handleDownloadSong}
                onAttachFile={handleAttachTarget}
                onOpenLyrics={handleOpenSongLyrics}
                onOpenComments={(target) => setCommentsSong(target)}
                onDeleteSong={handleDeleteSong}
                onOpenVideo={handleOpenVideoDetail}
                onOpenArtist={handleOpenArtistDetail}
                onOpenPlaylist={handleOpenAndPlayPlaylist}
                onDeletePlaylist={handleDeletePlaylist}
                onOpenMakhedama={handleOpenMakhedamaPage}
              />
            )}

            {/* MUSIC PAGE — Audiomack-style ROW Layout + Playlists + Beats + MAKHEDAMA */}
            {activeTab === 'music' && (
              <div>
                {openedPlaylist ? (
                  <section aria-label={`Playlist ${openedPlaylist.name}`}>
                    <button
                      type="button"
                      onClick={handleGoBack}
                      className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#F5BE3F]/70 bg-black px-3 py-1.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>BACK TO MUSIC</span>
                    </button>

                    <div className="mb-4 flex items-center gap-4 border-b border-white/10 pb-4">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#00D4FF]/25 bg-black">
                        {openedPlaylist.coverDataUrl ? (
                          <img
                            src={openedPlaylist.coverDataUrl}
                            alt={openedPlaylist.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ElectricALogo compact className="h-full w-full" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h1 className="truncate text-xl font-extrabold text-white">
                          {openedPlaylist.name}
                        </h1>
                        <p className="mt-0.5 truncate text-xs font-semibold text-[#F5BE3F]">
                          {openedPlaylist.artist} · {openedPlaylistSongs.length}{' '}
                          {openedPlaylistSongs.length === 1 ? 'song' : 'songs'}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleOpenAndPlayPlaylist(openedPlaylist, true)}
                          className="mt-2.5 min-h-[38px] rounded-full bg-[#F5BE3F] px-5 py-1.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow"
                        >
                          PLAY ALL
                        </button>
                      </div>
                    </div>

                    {renderRowsList(openedPlaylistSongs, openedPlaylist.id)}
                    <div aria-hidden="true" className="h-12" />
                  </section>
                ) : (
                  <section aria-label="Music Library">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h1 className="text-lg font-extrabold tracking-wide">
                        <span className="text-white">BAB&apos;LUSIBA </span>
                        <span className="text-[#F5BE3F]">MUSIC</span>
                      </h1>

                      <button
                        type="button"
                        onClick={() => setCreatePlaylistOpen(true)}
                        className="min-h-[38px] whitespace-nowrap shrink-0 rounded-full bg-[#F5BE3F] px-3.5 py-1.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow transition hover:bg-[#FFD05B]"
                      >
                        CREATE PLAYLIST
                      </button>
                    </div>

                    {/* Filter buttons */}
                    <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1">
                      <button
                        type="button"
                        onClick={() => replaceCurrentRoute((cur) => ({...cur, musicFilter: 'all'}))}
                        className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          musicFilter === 'all'
                            ? 'bg-[#F5C143] text-black'
                            : 'border border-white/15 bg-[#0E0E0E] text-white/80 hover:border-[#F5BE3F]/50'
                        }`}
                      >
                        All ({songs.length})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          replaceCurrentRoute((cur) => ({...cur, musicFilter: 'downloaded'}))
                        }
                        className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          musicFilter === 'downloaded'
                            ? 'bg-[#F5C143] text-black'
                            : 'border border-white/15 bg-[#0E0E0E] text-white/80 hover:border-[#F5BE3F]/50'
                        }`}
                      >
                        Downloaded ({offlineMeta.size})
                      </button>
                      <button
                        type="button"
                        onClick={() => replaceCurrentRoute((cur) => ({...cur, musicFilter: 'pinned'}))}
                        className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          musicFilter === 'pinned'
                            ? 'bg-[#F5C143] text-black'
                            : 'border border-white/15 bg-[#0E0E0E] text-white/80 hover:border-[#F5BE3F]/50'
                        }`}
                      >
                        Pinned (5)
                      </button>
                      <button
                        type="button"
                        onClick={() => replaceCurrentRoute((cur) => ({...cur, musicFilter: 'liked'}))}
                        className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          musicFilter === 'liked'
                            ? 'bg-[#F5C143] text-black'
                            : 'border border-white/15 bg-[#0E0E0E] text-white/80 hover:border-[#F5BE3F]/50'
                        }`}
                      >
                        Liked ({lovedSongIds.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => replaceCurrentRoute((cur) => ({...cur, musicFilter: 'beats'}))}
                        className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          musicFilter === 'beats'
                            ? 'bg-[#F5C143] text-black'
                            : 'border border-white/15 bg-[#0E0E0E] text-white/80 hover:border-[#F5BE3F]/50'
                        }`}
                      >
                        Beats ({beats.length})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          replaceCurrentRoute((cur) => ({...cur, musicFilter: 'makhedama'}))
                        }
                        className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                          musicFilter === 'makhedama'
                            ? 'bg-[#F5C143] text-black'
                            : 'border border-white/15 bg-[#0E0E0E] text-white/80 hover:border-[#F5BE3F]/50'
                        }`}
                      >
                        MAKHEDAMA (18)
                      </button>
                    </div>

                    {/* Playlists */}
                    {allPlaylists.length > 0 && musicFilter === 'all' && (
                      <div className="mb-4">
                        <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5BE3F]">
                          PLAYLISTS
                        </h2>
                        <div>
                          {allPlaylists.map((playlist) => (
                            <PlaylistRow
                              key={playlist.id}
                              playlist={playlist}
                              songCount={playlist.songIds.length}
                              isSystemPlaylist={playlist.id === LIKED_PLAYLIST_ID}
                              onPlay={(pl) => handleOpenAndPlayPlaylist(pl, true)}
                              onOpen={(pl) => handleOpenAndPlayPlaylist(pl, false)}
                              onDelete={handleDeletePlaylist}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Beats sub-view inside Music */}
                    {musicFilter === 'beats' && (
                      <div className="mb-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <h2 className="text-sm font-extrabold tracking-wide text-white">
                            AYBULLO <span className="text-[#F5BE3F]">BEATS</span>
                          </h2>
                          <button
                            type="button"
                            onClick={() => {
                              setAttachTargetSong(null);
                              setAddModalMode('beat');
                              setAddModalOpen(true);
                            }}
                            className="min-h-[36px] rounded-full bg-[#F5BE3F] px-4 py-1 text-xs font-extrabold tracking-wider text-black"
                          >
                            ADD BEAT
                          </button>
                        </div>
                        {renderRowsList(beats)}
                      </div>
                    )}

                    {/* Songs ROW list */}
                    {musicFilter !== 'makhedama' && musicFilter !== 'beats' && renderRowsList(filteredSongs)}

                    {/* Upcoming Album: MAKHEDAMA Teaser & Live Countdown */}
                    {(musicFilter === 'all' || musicFilter === 'makhedama') && (
                      <MakhedamaAlbumSection
                        onLockedTrackTap={handleLockedTrackTap}
                        onAlbumReleased={handleMakhedamaReleased}
                      />
                    )}

                    <div aria-hidden="true" className="h-24" />
                  </section>
                )}
              </div>
            )}

            {/* VIDEOS PAGE */}
            {activeTab === 'videos' && (
              <VideosView
                videos={allVideos}
                onAddVideoClick={() => {
                  setAttachTargetSong(null);
                  setAddModalMode('video');
                  setAddModalOpen(true);
                }}
                onOpenVideo={handleOpenVideoDetail}
                onDeleteVideo={handleDeleteVideo}
              />
            )}

            {/* PROFILE & BOOK ME PAGE */}
            {activeTab === 'profile' && (
              <ProfileView
                isLoggedIn={Boolean(firebaseUser)}
                authReady={authReady}
                currentProfile={currentProfile}
                songsCount={allLibraryTracks.length}
                beatsCount={beats.length}
                likedCount={lovedSongIds.length}
                offlineCount={offlineMeta.size}
                notificationsEnabled={notificationsEnabled}
                onOpenAuth={() => openAuthModal()}
                onGoogleQuickLogin={handleGoogleQuickLogin}
                onOpenEditProfile={() => setEditProfileOpen(true)}
                onLogout={handleLogout}
                onOpenFollowList={handleOpenFollowList}
                onEnableNotifications={handleEnableNotifications}
                onOpenLikedSongs={() =>
                  navigateForward({
                    ...ROOT_ROUTE,
                    tab: 'music',
                    playlistId: LIKED_PLAYLIST_ID,
                  })
                }
                onOpenBeats={() =>
                  navigateForward({
                    ...ROOT_ROUTE,
                    tab: 'music',
                    musicFilter: 'beats',
                  })
                }
                onOpenMakhedama={handleOpenMakhedamaPage}
              />
            )}
          </>
        )}
      </main>

      {showPlayerBar && (
        <PlayerBar
          currentSong={currentSong}
          coverDataUrl={currentCover}
          isPlaying={isPlaying}
          isLoadingAudio={isLoadingAudio}
          currentTime={currentTime}
          duration={duration}
          repeatMode={repeatMode}
          isCurrentDownloaded={currentSong ? offlineMeta.has(currentSong.id) : false}
          isLoved={currentSong ? likedSongsIdSet.has(currentSong.id) : false}
          loveCount={
            currentSong
              ? (loveCounts[currentSong.id] ?? (likedSongsIdSet.has(currentSong.id) ? 1 : 0))
              : 0
          }
          onTogglePlay={handleTogglePlay}
          onToggleLove={() => {
            if (currentSong) {
              handleToggleLove(currentSong);
            }
          }}
          onPrevious={handlePrevious}
          onNext={handleNext}
          onCycleRepeatMode={handleToggleRepeat}
          onOpenLyrics={() => {
            setLyricsSongId(currentSong?.id ?? null);
            setLyricsOpen(true);
          }}
          onOpenNowPlaying={() => navigateForward((cur) => ({...cur, nowPlaying: true}))}
          onDownloadCurrent={() => {
            if (currentSong) {
              handleDownloadSong(currentSong);
            }
          }}
        />
      )}

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectBottomTab} />

      <NowPlayingView
        isOpen={nowPlayingOpen}
        song={currentSong}
        fallbackTitle={newDropTitle}
        fallbackArtist={newDropArtist}
        coverDataUrl={currentSong ? currentCover : newDropCover}
        playCount={songPlaysMap[(currentSong ?? activeLatestSong)?.id ?? ''] ?? 0}
        artistVerified={verifiedArtistNames.has((currentSong?.artist ?? newDropArtist).toLowerCase())}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        repeatMode={repeatMode}
        isLoved={
          (currentSong ?? activeLatestSong)
            ? likedSongsIdSet.has((currentSong ?? activeLatestSong)!.id)
            : false
        }
        loveCount={
          (currentSong ?? activeLatestSong)
            ? (loveCounts[(currentSong ?? activeLatestSong)!.id] ??
              (likedSongsIdSet.has((currentSong ?? activeLatestSong)!.id) ? 1 : 0))
            : 0
        }
        onClose={handleGoBack}
        onTogglePlay={handleTogglePlay}
        onToggleLove={() => {
          const target = currentSong ?? activeLatestSong;
          if (target) {
            handleToggleLove(target);
          }
        }}
        onPrevious={handlePrevious}
        onNext={handleNext}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleRepeat={handleToggleRepeat}
        onOpenLyrics={() => {
          setLyricsSongId(currentSong?.id ?? activeLatestSong?.id ?? null);
          setLyricsOpen(true);
        }}
        onOpenComments={() => {
          const target = currentSong ?? activeLatestSong;
          if (target) {
            setCommentsSong(target);
          }
        }}
      />

      <LyricsDrawer
        song={lyricsSong}
        isOpen={lyricsOpen}
        readOnly={lyricsSong?.id === protectedLatestSongId}
        onClose={() => setLyricsOpen(false)}
        onSaveLyrics={handleSaveLyrics}
      />

      <AddSongModal
        isOpen={addModalOpen}
        mode={addModalMode}
        attachTargetSong={attachTargetSong}
        onClose={() => {
          setAddModalOpen(false);
          setAttachTargetSong(null);
        }}
        onAddAudioItem={handleAddAudioItem}
        onAddVideoItem={handleAddVideoItem}
        onAttachFileToSong={handleAttachFileToSong}
      />

      <CreatePlaylistModal
        isOpen={createPlaylistOpen}
        songs={songs}
        protectedLatestSongId={protectedLatestSongId}
        onProtectedBlocked={() => showNotice("This is Aybullo's Latest - Cannot add to playlist")}
        onClose={() => setCreatePlaylistOpen(false)}
        onCreatePlaylist={handleCreatePlaylist}
      />

      <AuthModal
        isOpen={authModalOpen}
        promptReason={authPromptReason}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(msg) => showNotice(msg)}
      />

      <EditProfileModal
        isOpen={editProfileOpen}
        profile={currentProfile}
        onClose={() => setEditProfileOpen(false)}
        onSave={handleSaveProfileUpdates}
      />

      <FollowListModal
        isOpen={followListState.open}
        title={followListState.kind === 'followers' ? 'Followers' : 'Following'}
        targetProfile={followListState.profile}
        kind={followListState.kind}
        items={followListState.items}
        loading={followListState.loading}
        onClose={() => setFollowListState((prev) => ({...prev, open: false}))}
        onSelectProfile={(pid) => handleOpenProfileById(pid)}
      />

      <CommentsDrawer
        isOpen={Boolean(commentsSong)}
        song={commentsSong}
        currentUserId={firebaseUser?.uid ?? null}
        currentProfile={currentProfile}
        isOwnerLoggedIn={Boolean(
          firebaseUser &&
            firebaseUser.email === OWNER_EMAIL &&
            firebaseUser.emailVerified &&
            currentProfile?.uid === OWNER_PROFILE_ID,
        )}
        onRequireLogin={(reason) => {
          setCommentsSong(null);
          openAuthModal(reason);
        }}
        onOpenProfile={(pid) => handleOpenProfileById(pid)}
        onClose={() => setCommentsSong(null)}
      />
    </div>
  );
}
