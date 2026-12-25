import {onAuthStateChanged, type User} from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Disc3,
  Download,
  Film,
  Headphones,
  Lock,
  MapPin,
  Mic2,
  Music,
  Play,
  Plus,
  PlusCircle,
  Radio,
  Settings as SettingsIcon,
  Sparkles,
  UploadCloud,
  User as UserIcon,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import aybulloAdBanner from './assets/images/aybullo_ad_banner_1797074269804.jpg';
import udlalaNgamCover from './assets/images/udlala_ngam_cover_1797074269429.jpg';
import {AddSongModal} from './components/AddSongModal';
import {AuthModal} from './components/AuthModal';
import {BottomNav} from './components/BottomNav';
import {ChartsView} from './components/ChartsView';
import {CommentsDrawer} from './components/CommentsDrawer';
import {CoverArtwork} from './components/CoverArtwork';
import {CreatePlaylistModal} from './components/CreatePlaylistModal';
import {
  ArtistDetailView,
  BeatDetailView,
  ProfileView,
  VideoDetailView,
} from './components/DetailViews';
import {DownloadsView} from './components/DownloadsView';
import {ElectricALogo} from './components/ElectricALogo';
import {ElectricSplash, SongLoadFlash} from './components/ElectricSplash';
import {HomeLiveVibes} from './components/HomeLiveVibes';
import {HomePillSearch} from './components/HomePillSearch';
import {
  HeroNewDropCarousel,
  MixedAudiobooksSwipeRow,
  MixedLatestUpcomingRow,
  TrendingSATop5,
} from './components/HomeDiscoverySections';
import {LyricsDrawer} from './components/LyricsDrawer';
import {
  DEFAULT_MAKHEDAMA_COVER,
  getMakhedamaTargetTimestamp,
  MakhedamaAlbumSection,
} from './components/MakhedamaAlbumSection';
import {
  BoostSongModal,
  PayFastCheckoutSheet,
  PremiumUpgradeModal,
  PremiumUpgradePanel,
  type CheckoutItem,
} from './components/MonetizationUI';
import {OfflineOverlay} from './components/OfflineOverlay';
import {AudiobookPaperPlayer} from './components/AudiobookPaperPlayer';
import {DeleteConfirmModal, EditAudiobookModal} from './components/AudiobookManageModals';
import {
  ReleasedAudiobooksGrid,
  UpcomingAudiobookCarousel,
} from './components/UpcomingAudiobookCarousel';
import {NowPlayingView} from './components/NowPlayingView';
import {PlayerBar} from './components/PlayerBar';
import {PlaylistRow} from './components/PlaylistRow';
import {FlatFeatherMark, PremiumALogo, SIBATUNE_FEATHER_TRANSPARENT} from './components/PremiumALogo';
import {PremiumToast, type PremiumToastData} from './components/PremiumToast';
import {UpdateAvailableSheet} from './components/UpdateAvailableSheet';
import {
  APP_CONFIG,
  compareVersions,
  getUpdateLaterCount,
  incrementUpdateLaterCount,
  MAX_UPDATE_LATER_TAPS,
  resetUpdateLaterCount,
  type AppConfig,
} from './config/appConfig';
import {ProducerChatModal} from './components/ProducerChatModal';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SearchView} from './components/SearchView';
import {SettingsModal} from './components/SettingsModal';
import {NowPlayingShareCardModal} from './components/NowPlayingShareCardModal';
import {ShareSheetModal} from './components/ShareSheetModal';
import {useScreenshotDetect} from './hooks/useScreenshotDetect';
import {SibaModView} from './components/SibaModView';
import {EditProfileModal, FollowListModal} from './components/SocialModals';
import {SongRow} from './components/SongRow';
import {UploadView} from './components/UploadView';
import {VideosView} from './components/VideosView';
import {VerifiedBadge} from './components/VerifiedBadge';
import {ProvincePickerModal} from './components/ProvincePickerModal';
import {WelcomeScreen} from './components/WelcomeScreen';
import {
  clearPremiumForAccount,
  clearWelcomeCompleted,
  formatDateReadable,
  getActivePremium,
  loadArtistModeMap,
  loadBoostsMap,
  loadNotifySet,
  PREMIUM_PRICES,
  saveArtistModeForAccount,
  saveBoostSong,
  savePremiumForAccount,
  toggleNotifyId,
  type AccountTier,
  type BoostRecord,
  type ComingSoonItem,
  type PremiumPlan,
} from './utils/monetizationStore';
import {fetchWaitlistState, toggleWaitlistNotify} from './utils/waitlistService';
import {
  DEFAULT_SIBAMOD_SETTINGS,
  isSibaModModified,
  loadSibaModSettings,
  saveSibaModSettings,
  sibaModEngine,
  type SibaModPreset,
  type SibaModSettings,
} from './utils/sibaModEngine';
import {loadHdMediaUrl, saveHdMediaBlob} from './utils/hdMediaStore';
import {PINNED_SONG_IDS} from './data/pinnedSongs';
import {CATALOG_SEARCH_SONGS, CATALOG_VIDEOS, FEATURED_ARTISTS} from './data/searchableCatalog';
import {
  OWNER_PROFILE_ID,
  SEED_ARTIST_PROFILES,
  formatCompactCount,
  isOwnerEmail,
  isProfileVerified,
  mapArtistIdToProfileId,
} from './data/socialSeed';
import {auth, trackAppEvent} from './firebase';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import type {
  ArtistProfile,
  AudiobookCategory,
  BeatChatThread,
  BeatMoodOption,
  BeatPriceOption,
  FollowEdge,
  MediaContentType,
  NavTab,
  NewReleaseInfo,
  Playlist,
  RepeatMode,
  SocialProfile,
  Song,
  SongStats,
  SyncedLyricLine,
  UserDownloadRecord,
  VideoItem,
} from './types/music';
import {
  type StudioStyleConfig,
  applyThemeCssVars,
  getBannerBadgeClasses,
  loadLocalStudioStyle,
  mergeStudioStyleWithDefaults,
  saveLocalStudioStyle,
} from './types/studioStyle';
import {
  deletePlaylistFromFirestore,
  ensureSeedArtists,
  ensureUserProfileOnAuth,
  fetchAllProfiles,
  fetchAllSongStats,
  fetchFollowList,
  fetchMyFollowerIds,
  fetchMyFollowingIds,
  fetchUserDownloadsFromFirestore,
  fetchUserLikedSongIds,
  fetchUserPlaylistsFromFirestore,
  getActorProfileId,
  incrementSongCounterField,
  loadLocalSongPlays,
  logoutFirebaseUser,
  openOrCreateBeatChat,
  publishUploadedSongToFirestore,
  recordSongPlayInFirestore,
  removeUserDownloadFromFirestore,
  saveLocalSongPlays,
  consumeGoogleRedirectResult,
  isRedirectPending,
  saveStudioStyleInFirestore,
  signInWithGoogleSmart,
  submitReportToFirestore,
  subscribeStudioStyle,
  syncPlaylistToFirestore,
  syncUserDownloadToFirestore,
  toggleFollowProfile,
  toggleSongLikeInFirestore,
  deleteAudiobookFromFirestore,
  deleteStorageUrlIfFirebase,
  updateAudiobookInFirestore,
  updateMyProfile,
  updateSongSyncedLyricsInFirestore,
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
  loadLyricsMap,
  loadSavedVolume,
  loadUserAddedSongs,
  loadVideos,
  saveAudioOffline,
  saveBeats,
  saveLatestReleaseLocal,
  saveLoveCounts,
  savePlaylists,
  saveSongLyrics,
  saveUserAddedSongs,
  saveVideos,
  saveVolumeLocal,
} from './utils/offlineStorage';
import {
  buildSongSlug,
  formatReleaseCountdown,
  formatReleaseDisplay,
  isSongScheduledLocked,
} from './utils/releaseUtils';
import {
  formatGreetingText,
  getJohannesburgTimeInfo,
  markGreetingShown,
  resolveGreetingName,
  shouldShowGreetingNow,
} from './utils/greetingUtils';
import {
  buildProvinceChart,
  buildSmartHomeMix,
  genreMatchesHomeFilter,
  loadUserProvince,
  saveUserProvince,
  type SAProvince,
} from './utils/sibaRules';

const DIRECT_AUDIO_EXT_RE = /\.(mp3|wav|m4a|ogg|aac|flac|opus|webm)(\?.*)?$/i;

const TAB_TITLES: Record<NavTab, string> = {
  home: 'Home',
  search: 'Discover',
  library: 'Library',
  premium: 'Premium',
  create: 'Create',
  profile: 'Profile',
};

const LIKED_PLAYLIST_ID = 'liked-songs-auto';

type LibrarySection =
  | 'all'
  | 'downloads'
  | 'liked'
  | 'playlists'
  | 'audiobooks'
  | 'songs'
  | 'beats'
  | 'charts'
  | 'videos'
  | 'makhedama';

type HomeCategoryFilter = 'all' | 'music' | 'audiobook' | 'podcast';

const MAKHEDAMA_COVER_URL = '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg';
const MAKHEDAMA_RELEASE_TS_KEY = 'aybullo_makhedama_release_ts_v1';
const MAKHEDAMA_INITIAL_COUNTDOWN_MS = ((68 * 24 + 12) * 3600 + 34 * 60 + 20) * 1000;

function MakhedamaMiniCountdown() {
  const [text, setText] = useState<string>('68d 12h');
  useEffect(() => {
    const compute = () => {
      let target = Date.now() + MAKHEDAMA_INITIAL_COUNTDOWN_MS;
      try {
        const saved = localStorage.getItem(MAKHEDAMA_RELEASE_TS_KEY);
        if (saved && Number.isFinite(Number(saved)) && Number(saved) > 0) {
          target = Number(saved);
        }
      } catch {
        // ignore storage errors
      }
      const diff = Math.max(0, target - Date.now());
      if (diff <= 0) {
        setText('OUT NOW');
        return;
      }
      const totalSecs = Math.floor(diff / 1000);
      const d = Math.floor(totalSecs / 86400);
      const h = Math.floor((totalSecs % 86400) / 3600);
      const m = Math.floor((totalSecs % 3600) / 60);
      setText(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`);
    };
    compute();
    const timer = window.setInterval(compute, 15000);
    return () => window.clearInterval(timer);
  }, []);
  return <span>{text}</span>;
}

interface AppRouteState {
  tab: NavTab;
  librarySection: LibrarySection;
  playlistId: string | null;
  artistId: string | null;
  videoId: string | null;
  beatId: string | null;
  makhedamaPageOpen: boolean;
  nowPlaying: boolean;
}

const ROOT_ROUTE: AppRouteState = {
  tab: 'home',
  librarySection: 'all',
  playlistId: null,
  artistId: null,
  videoId: null,
  beatId: null,
  makhedamaPageOpen: false,
  nowPlaying: false,
};

function isSameRoute(a: AppRouteState, b: AppRouteState): boolean {
  return (
    a.tab === b.tab &&
    a.librarySection === b.librarySection &&
    a.playlistId === b.playlistId &&
    a.artistId === b.artistId &&
    a.videoId === b.videoId &&
    a.beatId === b.beatId &&
    a.makhedamaPageOpen === b.makhedamaPageOpen &&
    a.nowPlaying === b.nowPlaying
  );
}

type NoticeState = PremiumToastData;

interface NoticeOptions {
  title?: string;
  subtitle?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

function inferNoticeTitle(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('offline') || lower.includes('no internet')) return 'No Internet';
  if (lower.includes('downloaded') || lower.includes('already saved')) return 'Download Done';
  if (lower.includes('could not download')) return 'Download Failed';
  if (lower.includes('could not stream')) return 'Playback Failed';
  if (lower.includes('loved ')) return 'Liked';
  if (lower.includes('removed') && lower.includes('liked')) return 'Unliked';
  if (lower.includes('playlist')) return 'Playlist Updated';
  if (lower.includes('sibamod') || lower.includes('mod applied')) return 'Mod Applied';
  if (lower.includes('uploaded') || lower.includes('published')) return 'Published';
  if (lower.includes('re-upped')) return 'Re-Upped';
  if (lower.includes('out now')) return 'New Release';
  if (lower.includes('could not') || lower.includes('failed')) return 'Action Failed';
  return 'SibaTune';
}

function getInitialRoute(): AppRouteState {
  if (typeof window === 'undefined') return ROOT_ROUTE;
  const tabParam = new URLSearchParams(window.location.search).get('tab')?.toLowerCase();
  if (tabParam === 'home' || tabParam === 'search' || tabParam === 'library') {
    return {...ROOT_ROUTE, tab: tabParam};
  }
  return ROOT_ROUTE;
}

export default function App() {
  const {isOnline, checking: checkingOnline, checkConnectivity} = useOnlineStatus();

  const [navStack, setNavStack] = useState<AppRouteState[]>(() => [getInitialRoute()]);
  const navStackRef = useRef<AppRouteState[]>(navStack);
  navStackRef.current = navStack;

  const currentRoute = navStack[navStack.length - 1] ?? ROOT_ROUTE;
  const activeTab = currentRoute.tab;
  const librarySection = currentRoute.librarySection;
  const activePlaylistId = currentRoute.playlistId;
  const nowPlayingOpen = currentRoute.nowPlaying;

  const [addedSongs, setAddedSongs] = useState<Song[]>(() => loadUserAddedSongs());
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [lovedSongIds, setLovedSongIds] = useState<string[]>([]);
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
  const [addModalMode, setAddModalMode] = useState<'beat' | 'video'>('beat');
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [activeBeatChatThread, setActiveBeatChatThread] = useState<BeatChatThread | null>(null);
  const [openingChatBusy, setOpeningChatBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [sibaModOpen, setSibaModOpen] = useState(false);
  const [sibaModSettings, setSibaModSettings] = useState<SibaModSettings>(() =>
    loadSibaModSettings(),
  );
  const prevSongForModRef = useRef<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(
    typeof Notification !== 'undefined' && Notification.permission === 'granted',
  );
  const [notifPromptOpen, setNotifPromptOpen] = useState(false);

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
  const [myFollowerIds, setMyFollowerIds] = useState<Set<string>>(new Set());
  const [lastPlayedRecord, setLastPlayedRecord] = useState<{
    songId: string;
    positionSec: number;
    durationSec: number;
    updatedAt: number;
  } | null>(null);
  const lastSavedPosRef = useRef<number>(0);
  const [songPlaysMap, setSongPlaysMap] = useState<Record<string, number>>(() =>
    loadLocalSongPlays(),
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authSigningIn, setAuthSigningIn] = useState(false);
  const [authLoginError, setAuthLoginError] = useState<string | null>(null);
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

  // SibaTune Studio & Beat Chat states
  const [splashDone, setSplashDone] = useState(false);
  const [homeCategoryFilter, setHomeCategoryFilter] = useState<HomeCategoryFilter>('all');
  const [activeGenreFilter, setActiveGenreFilter] = useState<string | null>(null);
  const [activeAudiobookCategory, setActiveAudiobookCategory] = useState<string | null>(null);
  const [userProvince, setUserProvince] = useState<SAProvince>(() => loadUserProvince());
  const [provincePickerOpen, setProvincePickerOpen] = useState(false);
  const [waitlistCounts, setWaitlistCounts] = useState<Record<string, number>>({});
  const [songStatsMap, setSongStatsMap] = useState<Record<string, SongStats>>({});
  const [syncedLyricsMap, setSyncedLyricsMap] = useState<Record<string, SyncedLyricLine[]>>({});
  const [languageMap, setLanguageMap] = useState<Record<string, string>>({});
  const [cloudDownloads, setCloudDownloads] = useState<UserDownloadRecord[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadInitialMediaType, setUploadInitialMediaType] = useState<MediaContentType>('music');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [studioStyle, setStudioStyle] = useState<StudioStyleConfig>(() => loadLocalStudioStyle());
  const [shareSong, setShareSong] = useState<Song | null>(null);
  const [shareCardSong, setShareCardSong] = useState<Song | null>(null);
  const [openedAudiobook, setOpenedAudiobook] = useState<Song | null>(null);
  const [editingAudiobook, setEditingAudiobook] = useState<Song | null>(null);
  const [deletingAudiobook, setDeletingAudiobook] = useState<Song | null>(null);
  const [audiobookEditSaving, setAudiobookEditSaving] = useState(false);
  const [audiobookDeleteBusy, setAudiobookDeleteBusy] = useState(false);
  const [playlistPickerSong, setPlaylistPickerSong] = useState<Song | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [greetingPill, setGreetingPill] = useState<{text: string; fading: boolean} | null>(null);
  const greetingFadeTimerRef = useRef<number | null>(null);
  const greetingHideTimerRef = useRef<number | null>(null);
  const greetingActiveRef = useRef(false);
  const deepLinkHandledRef = useRef(false);
  const unlockedAlertIdsRef = useRef<Set<string>>(new Set());

  // Account Tier, Premium & Boost state
  const [monetizationTick, setMonetizationTick] = useState(0);
  const [boostsMap, setBoostsMap] = useState<Record<string, BoostRecord>>(() => loadBoostsMap());
  const [notifyIds, setNotifyIds] = useState<Set<string>>(() => loadNotifySet());
  const [boostSongTarget, setBoostSongTarget] = useState<Song | null>(null);
  const [premiumModalOpen, setPremiumModalOpen] = useState(false);
  const [, setInterstitialOpen] = useState(false);
  const [openedComingSoonItem, setOpenedComingSoonItem] = useState<ComingSoonItem | null>(null);
  const [checkoutTarget, setCheckoutTarget] = useState<
    | {kind: 'premium'; plan: PremiumPlan; item: CheckoutItem}
    | {kind: 'boost'; song: Song; plan: '7d' | '30d'; item: CheckoutItem}
    | null
  >(null);
  const playCountSinceAdRef = useRef(0);

  // App Update System (APP_CONFIG v1.0.0, ready for Firebase remote config)
  const [updateConfig, setUpdateConfig] = useState<AppConfig>(APP_CONFIG);
  const [updateSheetOpen, setUpdateSheetOpen] = useState(false);
  const [updateLaterCount, setUpdateLaterCount] = useState<number>(() =>
    getUpdateLaterCount(APP_CONFIG.latestVersion),
  );

  useEffect(() => {
    if (compareVersions(APP_CONFIG.latestVersion, APP_CONFIG.currentVersion) > 0) {
      setUpdateConfig(APP_CONFIG);
      setUpdateLaterCount(getUpdateLaterCount(APP_CONFIG.latestVersion));
      setUpdateSheetOpen(true);
    }
  }, []);

  const openPremiumCheckout = useCallback((plan: PremiumPlan = 'monthly') => {
    const info = PREMIUM_PRICES[plan];
    setCheckoutTarget({
      kind: 'premium',
      plan,
      item: {
        kind: 'premium',
        title: `SibaTune Premium ${info.label}/${info.cadence}`,
        subtitle: plan === 'yearly' ? 'Yearly plan · SAVE 17%' : 'Monthly plan · Cancel anytime',
        amountZar: info.amountZar,
        benefits: ['No ads', 'Offline download', 'Full premium audiobooks'],
        successHeading: 'Premium Activated',
      },
    });
  }, []);

  const openBoostCheckout = useCallback((song: Song, plan: '7d' | '30d') => {
    const amountZar = plan === '7d' ? 50 : 120;
    const label = plan === '7d' ? '7 days' : '30 days';
    setCheckoutTarget({
      kind: 'boost',
      song,
      plan,
      item: {
        kind: 'boost',
        title: `Boost ${song.title}`,
        subtitle: `${label} · Top Latest & Upcoming card`,
        amountZar,
        benefits: ['Top Card Spot', 'Gold Boosted Badge', 'More Listeners'],
        successHeading: 'Boost Activated',
      },
    });
  }, []);

  const isOwnerLoggedIn = Boolean(
    firebaseUser &&
      isOwnerEmail(firebaseUser.email) &&
      firebaseUser.emailVerified &&
      currentProfile?.uid === OWNER_PROFILE_ID,
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const backFallbackTimerRef = useRef<number | null>(null);

  const songs = useMemo(() => {
    const merged = getMergedSongList(addedSongs, lyricsMap).filter(
      (s) => !(s.title || '').toLowerCase().includes('akukholula'),
    );
    return merged.map((s) => ({
      ...s,
      syncedLyrics: syncedLyricsMap[s.id] ?? s.syncedLyrics,
      language: languageMap[s.id] ?? s.language,
    }));
  }, [addedSongs, languageMap, lyricsMap, syncedLyricsMap]);

  const allVideos = useMemo(() => {
    const existingIds = new Set(videos.map((v) => v.id));
    return [...videos, ...CATALOG_VIDEOS.filter((v) => !existingIds.has(v.id))];
  }, [videos]);

  const allPlayableTracks = useMemo(() => {
    const map = new Map<string, Song>();
    for (const item of [...songs, ...beats, ...CATALOG_SEARCH_SONGS]) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values());
  }, [songs, beats]);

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
      artist: currentProfile?.displayName || 'Your Library',
      coverDataUrl: allPlayableTracks.find((s) => likedSongsIdSet.has(s.id) && s.coverDataUrl)
        ?.coverDataUrl,
      songIds: lovedSongIds,
      createdAt: 0,
    }),
    [allPlayableTracks, currentProfile?.displayName, likedSongsIdSet, lovedSongIds],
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
      setOpenedAudiobook(null);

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

  const handleSearchInputChange = (value: string) => {
    setSearchQuery(value);
    if (
      value.trim().length > 0 &&
      (currentRoute.tab !== 'search' ||
        currentRoute.artistId !== null ||
        currentRoute.videoId !== null ||
        currentRoute.beatId !== null ||
        currentRoute.makhedamaPageOpen ||
        currentRoute.nowPlaying)
    ) {
      navigateForward({...ROOT_ROUTE, tab: 'search'});
    }
  };

  const handlePillSearchSubmit = () => {
    if (
      currentRoute.tab !== 'search' ||
      currentRoute.artistId !== null ||
      currentRoute.videoId !== null ||
      currentRoute.beatId !== null ||
      currentRoute.makhedamaPageOpen ||
      currentRoute.nowPlaying
    ) {
      navigateForward({...ROOT_ROUTE, tab: 'search'});
    }
  };

  // Unified Home items (Songs + Audiobooks)
  const homeCatalogTracks = useMemo(() => {
    const map = new Map<string, Song>();
    for (const s of songs) {
      map.set(s.id, s);
    }
    for (const cs of CATALOG_SEARCH_SONGS) {
      if (!map.has(cs.id)) {
        map.set(cs.id, cs);
      }
    }
    return Array.from(map.values());
  }, [songs]);

  const HOME_GENRE_PILLS = [
    'All',
    'Amapiano',
    'Hip-Hop',
    'Gospel',
    'Afrobeat',
  ] as const;

  const HOME_AUDIOBOOK_CATEGORIES = [
    'Story',
    'Motivation',
    'History',
    'Comedy',
  ] as const;

  const homeFilteredTracks = useMemo(() => {
    return homeCatalogTracks.filter((item) => {
      const mType = item.mediaType === 'audiobook' ? 'audiobook' : 'music';
      if (homeCategoryFilter === 'podcast') {
        return (item.genre || '').toLowerCase().includes('podcast');
      }
      if (homeCategoryFilter !== 'all' && mType !== homeCategoryFilter) {
        return false;
      }
      if (homeCategoryFilter === 'music' && activeGenreFilter) {
        const target = activeGenreFilter.toLowerCase();
        const g = (item.genre || '').toLowerCase();
        if (target === 'hip-hop') {
          if (!g.includes('hip-hop') && !g.includes('hip hop') && !g.includes('hiphop')) return false;
        } else if (target === 'afrosounds') {
          if (!g.includes('afrosound') && !g.includes('afrobeat') && !g.includes('afro pop') && !g.includes('afropop') && !g.includes('afro house')) return false;
        } else if (!g.includes(target)) {
          return false;
        }
      }
      if (homeCategoryFilter === 'audiobook' && activeAudiobookCategory) {
        const cat = (item.category || item.genre || '').toLowerCase();
        if (cat !== activeAudiobookCategory.toLowerCase()) return false;
      }
      return true;
    });
  }, [activeAudiobookCategory, activeGenreFilter, homeCatalogTracks, homeCategoryFilter]);

  const offlineSongsList = useMemo(() => {
    return allPlayableTracks.filter((s) => offlineMeta.has(s.id));
  }, [allPlayableTracks, offlineMeta]);

  // Filtered library & universal search results
  const filteredSongs = useMemo(() => {
    return homeCatalogTracks.filter((s) => {
      if (librarySection === 'downloads' && !offlineMeta.has(s.id)) return false;
      if (librarySection === 'songs' && !s.pinned && (s.mediaType ?? 'music') !== 'music') return false;
      return true;
    });
  }, [homeCatalogTracks, librarySection, offlineMeta]);

  const searchMatchedSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@+/, '');
    const pool = new Map<string, Song>();
    for (const s of [...songs, ...CATALOG_SEARCH_SONGS]) {
      if (s.kind !== 'beat' && !pool.has(s.id)) {
        pool.set(s.id, s);
      }
    }
    const searchablePool = Array.from(pool.values());
    if (!q) return searchablePool.slice(0, 8);
    return searchablePool.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        (s.author ?? '').toLowerCase().includes(q) ||
        (s.narrator ?? '').toLowerCase().includes(q) ||
        (s.album ?? '').toLowerCase().includes(q) ||
        (s.genre ?? '').toLowerCase().includes(q) ||
        (s.category ?? '').toLowerCase().includes(q) ||
        (s.mediaType ?? 'music').toLowerCase().includes(q) ||
        s.link.toLowerCase().includes(q),
    );
  }, [songs, searchQuery]);

  const searchMatchedBeats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@+/, '');
    if (!q) return beats;
    return beats.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        (b.producers ?? b.artist).toLowerCase().includes(q) ||
        (b.genre ?? '').toLowerCase().includes(q) ||
        (b.beatPrice ?? 'FREE').toLowerCase().includes(q) ||
        (b.bpm ? `${b.bpm} bpm`.includes(q) : false),
    );
  }, [beats, searchQuery]);

  const searchMatchedVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@+/, '');
    if (!q) return allVideos;
    return allVideos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        (v.artist ?? 'aybullo').toLowerCase().includes(q) ||
        v.url.toLowerCase().includes(q),
    );
  }, [allVideos, searchQuery]);

  const searchMatchedPlaylists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@+/, '');
    if (!q) return allPlaylists;
    return allPlaylists.filter(
      (p) => p.name.toLowerCase().includes(q) || p.artist.toLowerCase().includes(q),
    );
  }, [allPlaylists, searchQuery]);

  const searchMatchedMakhedama = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^@+/, '');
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
    const q = searchQuery.trim().toLowerCase().replace(/^@+/, '');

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

    return combined.filter(
      (artist) =>
        artist.name.toLowerCase().includes(q) ||
        (artist.username && artist.username.toLowerCase().replace(/^@+/, '').includes(q)) ||
        artist.subtitle.toLowerCase().includes(q) ||
        artist.keywords.some((kw) => kw.includes(q) || q.includes(kw)),
    );
  }, [profilesMap, searchQuery]);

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

  const openedBeat = useMemo(() => {
    if (!currentRoute.beatId) return null;
    return (
      beats.find((b) => b.id === currentRoute.beatId) ??
      allPlayableTracks.find((t) => t.id === currentRoute.beatId && t.kind === 'beat') ??
      null
    );
  }, [allPlayableTracks, beats, currentRoute.beatId]);

  const currentSong = useMemo(
    () => allPlayableTracks.find((s) => s.id === currentSongId) ?? null,
    [allPlayableTracks, currentSongId],
  );

  // Best-effort, non-blocking screenshot detection -> opens Now Playing Share Card
  useScreenshotDetect(Boolean(currentSong ?? activeLatestSong), () => {
    const target = currentSong ?? activeLatestSong;
    if (target) {
      setShareCardSong(target);
    }
  });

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

  const newDropTitle = latestRelease?.title ?? activeLatestSong?.title ?? 'SibaTune';
  const newDropArtist = latestRelease?.artist ?? activeLatestSong?.artist ?? 'Various Artists';
  const newDropCover = currentSong
    ? currentCover
    : (latestRelease?.coverDataUrl ?? activeLatestSong?.coverDataUrl);

  const showNotice = useCallback((message: string, options?: NoticeOptions) => {
    setNotice({
      id: Date.now() + Math.floor(Math.random() * 1000),
      title: options?.title || inferNoticeTitle(message),
      subtitle: options?.subtitle ?? message,
      onRetry: options?.onRetry,
      retryLabel: options?.retryLabel,
    });
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 4000);
  }, []);

  const canManageAudiobook = useCallback(
    (book: Song): boolean => {
      if (
        book.id.startsWith('sample-') ||
        book.id === 'makhedama-album' ||
        book.id.startsWith('catalog-')
      ) {
        return false;
      }
      if (isOwnerLoggedIn) return true;
      if (!firebaseUser) return false;
      if (book.uploaderUid && book.uploaderUid === firebaseUser.uid) return true;
      if (
        book.uploaderEmail &&
        firebaseUser.email &&
        book.uploaderEmail.toLowerCase() === firebaseUser.email.toLowerCase()
      ) {
        return true;
      }
      return false;
    },
    [firebaseUser, isOwnerLoggedIn],
  );

  const handleSaveEditedAudiobook = useCallback(
    async (updated: Song, deletedChapterUrls: string[]) => {
      setAudiobookEditSaving(true);
      try {
        setAddedSongs((prev) => {
          const next = prev.map((s) => (s.id === updated.id ? updated : s));
          saveUserAddedSongs(next);
          return next;
        });
        setOpenedAudiobook((prev) => (prev && prev.id === updated.id ? updated : prev));

        await fetch('/api/uploaded-songs', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(updated),
        }).catch(() => {});

        await updateAudiobookInFirestore(updated).catch((err) => {
          console.error('[SibaTune] Failed to update audiobook in Firestore:', err);
        });

        for (const url of deletedChapterUrls) {
          await fetch('/api/uploads/delete-file', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({url}),
          }).catch(() => {});
          await deleteStorageUrlIfFirebase(url);
        }

        setEditingAudiobook(null);
        showNotice('Audiobook updated');
      } finally {
        setAudiobookEditSaving(false);
      }
    },
    [showNotice],
  );

  const handleToggleArchiveAudiobook = useCallback(
    async (book: Song) => {
      const updated: Song = {...book, isArchived: !book.isArchived};
      setAddedSongs((prev) => {
        const next = prev.map((s) => (s.id === updated.id ? updated : s));
        saveUserAddedSongs(next);
        return next;
      });
      await fetch('/api/uploaded-songs', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(updated),
      }).catch(() => {});
      await updateAudiobookInFirestore(updated).catch((err) => {
        console.error('[SibaTune] Failed to archive audiobook in Firestore:', err);
      });
      showNotice(updated.isArchived ? 'Audiobook hidden' : 'Audiobook restored');
    },
    [showNotice],
  );

  const handleConfirmDeleteAudiobook = useCallback(async () => {
    const book = deletingAudiobook;
    if (!book) return;
    setAudiobookDeleteBusy(true);
    try {
      setAddedSongs((prev) => {
        const next = prev.filter((s) => s.id !== book.id);
        saveUserAddedSongs(next);
        return next;
      });
      setOpenedAudiobook((prev) => (prev && prev.id === book.id ? null : prev));
      setEditingAudiobook((prev) => (prev && prev.id === book.id ? null : prev));
      setDeletingAudiobook(null);

      await deleteOfflineAudio(book.id).catch(() => {});
      await fetch(`/api/uploaded-songs/${encodeURIComponent(book.id)}`, {
        method: 'DELETE',
      }).catch(() => {});

      const urlsToClean = new Set<string>();
      if (book.coverDataUrl) urlsToClean.add(book.coverDataUrl);
      if (book.link) urlsToClean.add(book.link);
      if (book.previewAudioUrl) urlsToClean.add(book.previewAudioUrl);
      if (Array.isArray(book.chapters)) {
        for (const ch of book.chapters) {
          if (ch?.audioUrl) urlsToClean.add(ch.audioUrl);
        }
      }
      for (const u of urlsToClean) {
        await deleteStorageUrlIfFirebase(u);
      }

      await deleteAudiobookFromFirestore(book.id).catch((err) => {
        console.error('[SibaTune] Failed to delete audiobook from Firestore:', err);
      });

      showNotice('Audiobook deleted');
    } finally {
      setAudiobookDeleteBusy(false);
    }
  }, [deletingAudiobook, showNotice]);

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
      const [allProfiles, allStats, serverResp] = await Promise.all([
        fetchAllProfiles().catch(() => SEED_ARTIST_PROFILES),
        fetchAllSongStats().catch(() => ({} as Record<string, SongStats>)),
        navigator.onLine
          ? fetch('/api/uploaded-songs')
              .then((r) => (r.ok ? r.json() : {songs: []}))
              .catch(() => ({songs: []}))
          : Promise.resolve({songs: []}),
      ]);

      setProfilesMap((prev) => {
        const next = {...prev};
        for (const p of allProfiles) {
          next[p.uid] = p;
        }
        return next;
      });

      setSongStatsMap((prev) => ({...prev, ...allStats}));

      setSongPlaysMap((prev) => {
        const next = {...prev};
        for (const [sid, stat] of Object.entries(allStats)) {
          next[sid] = Math.max(next[sid] ?? 0, stat.plays || 0);
        }
        saveLocalSongPlays(next);
        return next;
      });

      // Hydrate synced karaoke lyrics & language from Firestore
      const syncedFromDb: Record<string, SyncedLyricLine[]> = {};
      const langFromDb: Record<string, string> = {};
      const textLyricsFromDb: Record<string, string> = {};
      for (const [sid, stat] of Object.entries(allStats)) {
        if (Array.isArray(stat.syncedLyrics) && stat.syncedLyrics.length > 0) {
          syncedFromDb[sid] = stat.syncedLyrics;
        }
        if (stat.language) {
          langFromDb[sid] = stat.language;
        }
        if (stat.lyrics) {
          textLyricsFromDb[sid] = stat.lyrics;
        }
      }
      if (Object.keys(syncedFromDb).length > 0) {
        setSyncedLyricsMap((prev) => ({...prev, ...syncedFromDb}));
      }
      if (Object.keys(langFromDb).length > 0) {
        setLanguageMap((prev) => ({...prev, ...langFromDb}));
      }
      if (Object.keys(textLyricsFromDb).length > 0) {
        setLyricsMap((prev) => ({...textLyricsFromDb, ...prev}));
      }

      // Merge cloud-uploaded songs & beats from Firestore & Express registry so uploads persist across phones
      const serverSongs = Array.isArray((serverResp as {songs?: Song[]}).songs)
        ? ((serverResp as {songs: Song[]}).songs)
        : [];
      const cloudSongsFromStats: Song[] = Object.values(allStats)
        .filter(
          (st) =>
            st.isUploaded &&
            st.audioUrl &&
            st.title &&
            !st.title.toLowerCase().includes('akukholula'),
        )
        .map((st) => ({
          id: st.songId,
          title: st.title,
          artist: st.artist || 'Artist',
          author: st.author,
          narrator: st.narrator,
          category: st.category,
          chapters: st.chapters,
          isPremiumOnly: st.isPremiumOnly,
          isArchived: st.isArchived,
          previewAudioUrl: st.previewAudioUrl,
          link: st.audioUrl || '',
          pinned: false,
          coverDataUrl: st.coverDataUrl || undefined,
          lyrics: st.lyrics || '',
          syncedLyrics: st.syncedLyrics,
          language: st.language,
          genre: st.genre || 'Amapiano',
          featuredArtists: st.featuredArtists,
          producers: st.producers,
          moods: st.moods,
          isExplicit: st.isExplicit,
          description: st.description,
          isrc: st.isrc,
          upc: st.upc,
          recordLabel: st.recordLabel,
          locationTag: st.locationTag,
          mediaType: st.mediaType ?? 'music',
          album: st.album || '',
          releaseDate: st.releaseDate || '',
          releaseAtMs: st.releaseAtMs,
          publisher: st.publisher || '© / SibaTune',
          durationSec: st.durationSec,
          audioFingerprint: st.audioFingerprint,
          isUploaded: true,
          uploaderUid: st.uploaderUid,
          addedAt: st.createdAtMs || Date.now(),
          kind: (st.kind === 'beat' ? 'beat' : 'song') as 'song' | 'beat',
          beatPrice: st.beatPrice,
          bpm: st.bpm,
        }));

      const incomingCloudItems = [...serverSongs, ...cloudSongsFromStats];
      const incomingBeats = incomingCloudItems.filter((item) => item.kind === 'beat');
      const incomingSongs = incomingCloudItems.filter((item) => item.kind !== 'beat');

      if (incomingBeats.length > 0) {
        setBeats((prev) => {
          const map = new Map(prev.map((b) => [b.id, b]));
          let changed = false;
          for (const cb of incomingBeats) {
            const existing = map.get(cb.id);
            if (!existing) {
              map.set(cb.id, {...cb, pinned: false, kind: 'beat'});
              changed = true;
            } else if (
              existing.beatPrice !== cb.beatPrice ||
              existing.bpm !== cb.bpm ||
              existing.producers !== cb.producers ||
              existing.genre !== cb.genre
            ) {
              map.set(cb.id, {
                ...existing,
                beatPrice: cb.beatPrice ?? existing.beatPrice,
                bpm: cb.bpm ?? existing.bpm,
                producers: cb.producers ?? existing.producers,
                genre: cb.genre ?? existing.genre,
              });
              changed = true;
            }
          }
          if (!changed) return prev;
          const next = Array.from(map.values()).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
          saveBeats(next);
          return next;
        });
      }

      if (incomingSongs.length > 0) {
        setAddedSongs((prev) => {
          const map = new Map(prev.map((s) => [s.id, s]));
          let changed = false;
          for (const cs of incomingSongs) {
            if (PINNED_SONG_IDS.has(cs.id)) continue;
            const existing = map.get(cs.id);
            if (!existing) {
              map.set(cs.id, {...cs, pinned: false, kind: 'song'});
              changed = true;
            } else if (
              existing.releaseAtMs !== cs.releaseAtMs ||
              existing.mediaType !== cs.mediaType ||
              existing.producers !== cs.producers ||
              existing.featuredArtists !== cs.featuredArtists ||
              existing.recordLabel !== cs.recordLabel ||
              existing.locationTag !== cs.locationTag ||
              existing.album !== cs.album ||
              existing.title !== cs.title ||
              existing.artist !== cs.artist ||
              existing.author !== cs.author ||
              existing.category !== cs.category ||
              existing.isPremiumOnly !== cs.isPremiumOnly ||
              existing.isArchived !== cs.isArchived ||
              existing.durationSec !== cs.durationSec ||
              existing.description !== cs.description ||
              existing.previewAudioUrl !== cs.previewAudioUrl ||
              (existing.chapters?.length || 0) !== (cs.chapters?.length || 0)
            ) {
              map.set(cs.id, {
                ...existing,
                title: cs.title || existing.title,
                artist: cs.artist || existing.artist,
                author: cs.author ?? existing.author,
                narrator: cs.narrator ?? existing.narrator,
                category: cs.category ?? existing.category,
                chapters: cs.chapters ?? existing.chapters,
                isPremiumOnly: cs.isPremiumOnly ?? existing.isPremiumOnly,
                isArchived: cs.isArchived ?? existing.isArchived,
                previewAudioUrl: cs.previewAudioUrl ?? existing.previewAudioUrl,
                durationSec: cs.durationSec ?? existing.durationSec,
                releaseAtMs: cs.releaseAtMs ?? existing.releaseAtMs,
                mediaType: cs.mediaType ?? existing.mediaType,
                producers: cs.producers ?? existing.producers,
                featuredArtists: cs.featuredArtists ?? existing.featuredArtists,
                moods: cs.moods ?? existing.moods,
                isExplicit: cs.isExplicit ?? existing.isExplicit,
                description: cs.description ?? existing.description,
                isrc: cs.isrc ?? existing.isrc,
                upc: cs.upc ?? existing.upc,
                recordLabel: cs.recordLabel ?? existing.recordLabel,
                locationTag: cs.locationTag ?? existing.locationTag,
                album: cs.album ?? existing.album,
              });
              changed = true;
            }
          }
          if (!changed) return prev;
          const next = Array.from(map.values()).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
          saveUserAddedSongs(next);
          return next;
        });
      }
    } catch {
      // ignore offline social refresh errors
    }
  }, []);

  useEffect(() => {
    refreshOfflineMetadata();
    refreshSocialData();

    if (isRedirectPending()) {
      setAuthSigningIn(true);
    }

    void consumeGoogleRedirectResult().then(({user, wasPending, error}) => {
      if (user) {
        setAuthLoginError(null);
        setAuthSigningIn(false);
        showNotice('Signed in with Google!');
      } else if (error) {
        setAuthLoginError("Login didn't finish, please try again");
        setAuthSigningIn(false);
      } else if (wasPending) {
        // User returned from redirect without completing login (e.g., cancelled/backed out)
        if (!auth.currentUser) {
          setAuthLoginError("Login didn't finish, please try again");
        }
        setAuthSigningIn(false);
      }
    });

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setAuthLoginError(null);
        setAuthSigningIn(false);
      }
      if (!user) {
        setCurrentProfile(null);
        setMyFollowingIds(new Set());
        setMyFollowerIds(new Set());
        setCloudDownloads([]);
        setLovedSongIds([]);
        setPlaylists([]);
        setLastPlayedRecord(null);
        return;
      }
      try {
        await ensureSeedArtists();
        const profile = await ensureUserProfileOnAuth(user);
        setCurrentProfile(profile);
        setProfilesMap((prev) => ({...prev, [profile.uid]: profile}));

        const actorId = getActorProfileId(user);
        const [followingSet, followerSet, cloudLiked, cloudDl, cloudPls] = await Promise.all([
          fetchMyFollowingIds(actorId).catch(() => new Set<string>()),
          fetchMyFollowerIds(actorId).catch(() => new Set<string>()),
          fetchUserLikedSongIds(actorId).catch(() => []),
          fetchUserDownloadsFromFirestore(actorId).catch(() => []),
          fetchUserPlaylistsFromFirestore(actorId).catch(() => []),
        ]);

        setMyFollowingIds(followingSet);
        setMyFollowerIds(followerSet);
        setCloudDownloads(cloudDl);

        // User-scoped cache isolation: never leak another user's liked songs or playlists
        let userLocalLoved: string[] = [];
        try {
          const raw = localStorage.getItem(`sibatune_loved_${actorId}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) userLocalLoved = parsed.filter((x) => typeof x === 'string');
          }
        } catch {
          // ignore
        }
        const scopedLoved = Array.from(new Set([...cloudLiked, ...userLocalLoved]));
        setLovedSongIds(scopedLoved);
        try {
          localStorage.setItem(`sibatune_loved_${actorId}`, JSON.stringify(scopedLoved));
        } catch {
          // ignore
        }

        let userLocalPls: Playlist[] = [];
        try {
          const raw = localStorage.getItem(`sibatune_playlists_${actorId}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) userLocalPls = parsed as Playlist[];
          }
        } catch {
          // ignore
        }
        const plById = new Map<string, Playlist>();
        for (const cp of cloudPls) plById.set(cp.id, cp);
        for (const lp of userLocalPls) {
          if (!plById.has(lp.id)) plById.set(lp.id, lp);
        }
        const scopedPls = Array.from(plById.values());
        setPlaylists(scopedPls);
        try {
          localStorage.setItem(`sibatune_playlists_${actorId}`, JSON.stringify(scopedPls));
        } catch {
          // ignore
        }

        try {
          const rawLast = localStorage.getItem(`sibatune_last_played_${actorId}`);
          if (rawLast) {
            const parsed = JSON.parse(rawLast);
            if (parsed && typeof parsed.songId === 'string') {
              setLastPlayedRecord(parsed);
            }
          } else {
            setLastPlayedRecord(null);
          }
        } catch {
          setLastPlayedRecord(null);
        }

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

  // Realtime SibaTune STUDIO sync (Firestore + Express SSE) so all fans see Owner updates immediately
  useEffect(() => {
    const unsubFirestore = subscribeStudioStyle((nextStyle) => {
      setStudioStyle(nextStyle);
    });

    if (!navigator.onLine) {
      return () => {
        unsubFirestore();
      };
    }

    fetch('/api/studio-style')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {style?: Partial<StudioStyleConfig> | null} | null) => {
        if (data?.style) {
          const merged = mergeStudioStyleWithDefaults(data.style);
          setStudioStyle((prev) =>
            (merged.updatedAtMs ?? 0) >= (prev.updatedAtMs ?? 0) ? merged : prev,
          );
          saveLocalStudioStyle(merged);
        }
      })
      .catch(() => {});

    let styleSse: EventSource | null = null;
    try {
      styleSse = new EventSource('/api/studio-style/stream');
      styleSse.onmessage = (event) => {
        try {
          const raw = JSON.parse(event.data) as Partial<StudioStyleConfig>;
          if (raw && typeof raw === 'object') {
            const merged = mergeStudioStyleWithDefaults(raw);
            setStudioStyle(merged);
            saveLocalStudioStyle(merged);
          }
        } catch {
          // ignore malformed SSE studio style payload
        }
      };
    } catch {
      // ignore SSE unsupported
    }

    return () => {
      unsubFirestore();
      styleSse?.close();
    };
  }, []);

  // Live Theme CSS variable injection without stopping audio
  useEffect(() => {
    applyThemeCssVars(studioStyle.theme);
  }, [studioStyle.theme]);

  // Live scheduled release countdown & automatic unlock alerts
  const hasScheduledLockedTrack = useMemo(
    () => allPlayableTracks.some((s) => typeof s.releaseAtMs === 'number' && s.releaseAtMs > nowMs),
    [allPlayableTracks, nowMs],
  );

  useEffect(() => {
    if (!hasScheduledLockedTrack) return;
    const timer = window.setInterval(() => {
      const ts = Date.now();
      let unlockedAny = false;
      for (const tr of allPlayableTracks) {
        if (
          typeof tr.releaseAtMs === 'number' &&
          tr.releaseAtMs <= ts &&
          !unlockedAlertIdsRef.current.has(tr.id)
        ) {
          unlockedAlertIdsRef.current.add(tr.id);
          unlockedAny = true;
          showNotice(`🔥 ${tr.title} is OUT NOW!`);
        }
      }
      if (unlockedAny) {
        setNowMs(ts);
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [allPlayableTracks, hasScheduledLockedTrack, showNotice]);

  // Show greeting ONCE per Johannesburg period per day via localStorage, 4s then fade & collapse
  const triggerGreetingIfDue = useCallback(() => {
    if (!firebaseUser) return;
    const info = getJohannesburgTimeInfo();
    if (!shouldShowGreetingNow(info)) return;

    const name = resolveGreetingName(firebaseUser, currentProfile);
    const text = formatGreetingText(info.label, name);

    markGreetingShown(info);
    greetingActiveRef.current = true;
    setGreetingPill({text, fading: false});

    if (greetingFadeTimerRef.current) window.clearTimeout(greetingFadeTimerRef.current);
    if (greetingHideTimerRef.current) window.clearTimeout(greetingHideTimerRef.current);

    greetingFadeTimerRef.current = window.setTimeout(() => {
      setGreetingPill((prev) => (prev ? {...prev, fading: true} : null));
    }, 4000);

    greetingHideTimerRef.current = window.setTimeout(() => {
      greetingActiveRef.current = false;
      setGreetingPill(null);
    }, 4450);
  }, [currentProfile, firebaseUser]);

  useEffect(() => {
    if (!splashDone || !authReady || !firebaseUser) return;
    triggerGreetingIfDue();
  }, [authReady, firebaseUser, splashDone, triggerGreetingIfDue]);

  // Hydrate real waitlist counts & user notification state from persistent server DB
  useEffect(() => {
    if (!firebaseUser) return;
    let cancelled = false;
    void fetchWaitlistState(firebaseUser.uid)
      .then((state) => {
        if (cancelled) return;
        setWaitlistCounts(state.counts);
        setNotifyIds(state.notifiedIds);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [firebaseUser]);

  const handleToggleUpcomingNotify = useCallback(
    async (itemId: string, itemTitle?: string) => {
      if (!firebaseUser) return;
      try {
        const res = await toggleWaitlistNotify(itemId, firebaseUser.uid);
        setWaitlistCounts((prev) => ({...prev, [res.itemId]: res.count}));
        setNotifyIds((prev) => {
          const next = new Set(prev);
          if (res.notified) next.add(res.itemId);
          else next.delete(res.itemId);
          return next;
        });
        showNotice(
          res.notified
            ? `Reminder set for ${itemTitle || 'this release'}.`
            : `Reminder removed for ${itemTitle || 'this release'}.`,
        );
      } catch {
        const next = toggleNotifyId(itemId);
        setNotifyIds(new Set(next));
        showNotice(
          next.has(itemId)
            ? 'Could not reach server. Saved locally only.'
            : 'Could not reach server. Removed locally.',
        );
      }
    },
    [firebaseUser, showNotice],
  );

  // Update visible inline greeting text seamlessly if user's profile loads during the 4s display
  useEffect(() => {
    if (!greetingActiveRef.current) return;
    const info = getJohannesburgTimeInfo();
    const name = resolveGreetingName(firebaseUser, currentProfile);
    const updatedText = formatGreetingText(info.label, name);
    setGreetingPill((prev) => (prev && prev.text !== updatedText ? {...prev, text: updatedText} : prev));
  }, [currentProfile, firebaseUser]);

  useEffect(() => {
    return () => {
      if (greetingFadeTimerRef.current) window.clearTimeout(greetingFadeTimerRef.current);
      if (greetingHideTimerRef.current) window.clearTimeout(greetingHideTimerRef.current);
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

  // Keep SIBAMOD settings synced live with the active audio element & persist if Stay On is enabled
  useEffect(() => {
    saveSibaModSettings(sibaModSettings);
    sibaModEngine.applySettings(audioRef.current, sibaModSettings);
  }, [sibaModSettings, currentSongId, isPlaying]);

  // Reset SIBAMOD when changing tracks unless "Stay on" is toggled on
  useEffect(() => {
    if (prevSongForModRef.current && prevSongForModRef.current !== currentSongId) {
      if (!sibaModSettings.stayOn && isSibaModModified(sibaModSettings)) {
        const resetNext = {...DEFAULT_SIBAMOD_SETTINGS, stayOn: false};
        setSibaModSettings(resetNext);
        sibaModEngine.applySettings(audioRef.current, resetNext);
      }
    }
    prevSongForModRef.current = currentSongId;
  }, [currentSongId, sibaModSettings]);

  const handleChangeSibaMod = useCallback((next: SibaModSettings) => {
    setSibaModSettings(next);
    sibaModEngine.resumeIfNeeded();
    sibaModEngine.applySettings(audioRef.current, next);
  }, []);

  const handleApplySibaModPreset = useCallback(
    (preset: SibaModPreset) => {
      const next: SibaModSettings = {
        ...DEFAULT_SIBAMOD_SETTINGS,
        ...preset.settings,
        stayOn: sibaModSettings.stayOn,
        activePresetId: preset.id,
      };
      setSibaModSettings(next);
      sibaModEngine.resumeIfNeeded();
      sibaModEngine.applySettings(audioRef.current, next);
      showNotice(`${preset.name} is now live on your track.`, {
        title: 'Mod Applied',
        subtitle: `${preset.name} • ${preset.tagline}`,
      });
    },
    [showNotice, sibaModSettings.stayOn],
  );

  const handleResetSibaMod = useCallback(() => {
    const next: SibaModSettings = {
      ...DEFAULT_SIBAMOD_SETTINGS,
      stayOn: sibaModSettings.stayOn,
    };
    setSibaModSettings(next);
    sibaModEngine.applySettings(audioRef.current, next);
    showNotice('All SIBAMOD effects cleared back to original.', {
      title: 'Mod Reset',
      subtitle: 'Playing original studio mix',
    });
  }, [showNotice, sibaModSettings.stayOn]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const resolveDirectAudioUrl = useCallback(
    async (
      url: string,
    ): Promise<{kind: 'audio' | 'webpage'; audioUrl?: string; resolvedUrl?: string; isLocalUpload?: boolean}> => {
      if (url.startsWith('/api/uploads/')) {
        return {kind: 'audio', audioUrl: url, isLocalUpload: true};
      }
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

  const countedPlaysRef = useRef<Set<string> | null>(null);
  const countedPlaysActorRef = useRef<string>('');

  const incrementSongPlayStats = useCallback(
    (song: Song) => {
      const actorKey = firebaseUser ? getActorProfileId(firebaseUser) : 'guest-device';
      const storageKey = `sibatune_counted_plays_${actorKey}`;
      if (!countedPlaysRef.current || countedPlaysActorRef.current !== actorKey) {
        countedPlaysActorRef.current = actorKey;
        try {
          const raw = localStorage.getItem(storageKey);
          const arr = raw ? (JSON.parse(raw) as string[]) : [];
          countedPlaysRef.current = new Set(Array.isArray(arr) ? arr : []);
        } catch {
          countedPlaysRef.current = new Set();
        }
      }
      // REAL PLAYS: 1 user = 1 count. Repeat by same user stays 1.
      if (countedPlaysRef.current.has(song.id)) return;
      countedPlaysRef.current.add(song.id);
      try {
        localStorage.setItem(storageKey, JSON.stringify(Array.from(countedPlaysRef.current)));
      } catch {
        // ignore storage errors
      }

      trackAppEvent('play_song', {song_id: song.id, song_title: song.title});
      setSongPlaysMap((prev) => {
        const next = {...prev, [song.id]: (prev[song.id] ?? 0) + 1};
        saveLocalSongPlays(next);
        return next;
      });
      setSongStatsMap((prev) => {
        const cur = prev[song.id];
        const nextPlays = (cur?.plays ?? 0) + 1;
        return {
          ...prev,
          [song.id]: {
            ...(cur || {
              songId: song.id,
              title: song.title,
              artist: song.artist,
              artistProfileId: OWNER_PROFILE_ID,
              likesCount: 0,
            }),
            plays: nextPlays,
            weeklyPlays: (cur?.weeklyPlays ?? 0) + 1,
            monthlyPlays: (cur?.monthlyPlays ?? 0) + 1,
          },
        };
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
    },
    [firebaseUser],
  );

  const playSong = useCallback(
    async (song: Song, playlistContextId: string | null = null) => {
      if (!firebaseUser) {
        setAuthPromptReason('Sign in to play music on SibaTune.');
        setAuthModalOpen(true);
        return;
      }
      if (isSongScheduledLocked(song)) {
        showNotice(
          `🔒 Locked until ${formatReleaseDisplay(song)} (${formatReleaseCountdown(song.releaseAtMs!)})`,
        );
        return;
      }

      const audio = audioRef.current;
      if (!audio) return;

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

      // Lock in audio session & MediaSession immediately inside user gesture
      // (REAL PLAYS: Do NOT count on click — counted in onTimeUpdate after 30s or 50% listened)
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
            `"${song.title}" isn't saved offline yet. Play a downloaded song from Downloads.`,
            {
              title: 'No Internet',
              subtitle: `"${song.title}" isn't downloaded yet.`,
              onRetry: () => void playSong(song, playlistContextId),
            },
          );
          return;
        }

        if (!song.link) {
          setIsPlaying(false);
          stopBackgroundAudioKeepalive();
          syncMediaSessionPlaybackState('paused');
          setIsLoadingAudio(false);
          showNotice(`Audio stream not uploaded yet for "${song.title}".`);
          return;
        }

        const resolved = await resolveDirectAudioUrl(song.link);
        if (resolved.kind === 'audio' && resolved.audioUrl) {
          if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = null;
          }
          const streamUrl = resolved.isLocalUpload
            ? resolved.audioUrl
            : `/api/proxy-audio?url=${encodeURIComponent(resolved.audioUrl)}`;
          audio.src = streamUrl;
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
          showNotice(`"${song.title}" audio stream is not available yet on SibaTune.`);
        }
      } catch {
        setIsPlaying(false);
        stopBackgroundAudioKeepalive();
        syncMediaSessionPlaybackState('paused');
        showNotice(`Could not stream "${song.title}" right now.`, {
          title: 'Playback Error',
          subtitle: 'Check your connection or try again.',
          onRetry: () => void playSong(song, playlistContextId),
        });
      } finally {
        setIsLoadingAudio(false);
      }
    },
    [allPlaylists, currentSongId, firebaseUser, incrementSongPlayStats, latestRelease, resolveDirectAudioUrl, showNotice, volume],
  );

  const recordAdSongStep = useCallback(() => {
    // Test ads removed cleanly — no fake ad breaks or toast spam.
  }, []);

  const openSongView = useCallback(
    (song: Song, playlistContextId: string | null = null) => {
      if (isSongScheduledLocked(song)) {
        showNotice(
          `🔒 Locked until ${formatReleaseDisplay(song)} (${formatReleaseCountdown(song.releaseAtMs!)})`,
        );
        return;
      }
      if (song.id !== currentSongId) {
        recordAdSongStep();
      }
      playSong(song, playlistContextId);
      navigateForward((cur) => ({
        ...cur,
        nowPlaying: true,
      }));
    },
    [currentSongId, navigateForward, playSong, recordAdSongStep, showNotice],
  );

  const handleOpenAndPlayPlaylist = useCallback(
    (playlist: Playlist, autoPlay = true) => {
      navigateForward({
        ...ROOT_ROUTE,
        tab: 'library',
        librarySection: 'playlists',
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
        beatId: null,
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
        beatId: null,
        makhedamaPageOpen: false,
        nowPlaying: false,
      }));
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [navigateForward],
  );

  const handleOpenBeatDetail = useCallback(
    (beat: Song) => {
      navigateForward((cur) => ({
        ...cur,
        beatId: beat.id,
        artistId: null,
        videoId: null,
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
      beatId: null,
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
    if (currentSong?.kind === 'beat' && beats.length > 0) return beats;
    if (activeTab === 'library' && librarySection === 'beats' && beats.length > 0 && !currentSong) {
      return beats;
    }
    return songs;
  }, [
    activeTab,
    allPlayableTracks,
    allPlaylists,
    beats,
    currentSong,
    librarySection,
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
    recordAdSongStep();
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
  }, [activeQueue, currentSongId, pickRandomSong, playSong, playingPlaylistId, recordAdSongStep, repeatMode]);

  const handlePrevious = useCallback(() => {
    if (activeQueue.length === 0) return;
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      syncMediaSessionPosition(audio);
      return;
    }
    recordAdSongStep();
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
  }, [activeQueue, currentSongId, pickRandomSong, playSong, playingPlaylistId, recordAdSongStep, repeatMode]);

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
    setNotifPromptOpen(false);
    try {
      localStorage.setItem('sibatune_notif_prompt_dismissed_v1', '1');
    } catch {
      // ignore storage errors
    }
    if (ok) {
      showNotice('Phone release notifications enabled.');
    } else {
      showNotice('Please allow notifications in browser/phone settings to receive new release alerts.');
    }
  };

  useEffect(() => {
    if (!firebaseUser || !authReady) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'default') return;
    try {
      if (localStorage.getItem('sibatune_notif_prompt_dismissed_v1') === '1') return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      setNotifPromptOpen(true);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [authReady, firebaseUser]);

  const handleDownloadSong = useCallback(
    async (song: Song) => {
      const existing = await getOfflineAudio(song.id).catch(() => null);
      if (existing) {
        await refreshOfflineMetadata();
        showNotice(`"${song.title}" is already saved inside SibaTune for offline playback.`);
        return;
      }

      if (!navigator.onLine) {
        showNotice(`Connect to download "${song.title}" from SibaTune.`, {
          title: 'No Internet',
          subtitle: `Reconnect to download "${song.title}".`,
          onRetry: () => void handleDownloadSong(song),
        });
        return;
      }

      if (!song.link) {
        showNotice(`Audio stream not uploaded yet for "${song.title}".`);
        return;
      }

      setDownloadingIds((prev) => new Set(prev).add(song.id));
      try {
        const resolved = await resolveDirectAudioUrl(song.link);
        if (resolved.kind === 'audio' && resolved.audioUrl) {
          const fetchUrl = resolved.isLocalUpload
            ? resolved.audioUrl
            : `/api/proxy-audio?url=${encodeURIComponent(resolved.audioUrl)}`;
          const proxyResp = await fetch(fetchUrl);
          if (!proxyResp.ok) {
            throw new Error('Audio stream could not be downloaded.');
          }
          const blob = await proxyResp.blob();
          const safeName = `${song.title}.mp3`.replace(/[/\\?%*:|"<>]/g, '-');
          await saveAudioOffline(song.id, blob, safeName);
          await refreshOfflineMetadata();
          if (firebaseUser) {
            const actorId = getActorProfileId(firebaseUser);
            const rec: UserDownloadRecord = {
              songId: song.id,
              title: song.title,
              artist: song.artist,
              coverDataUrl: song.coverDataUrl,
              sizeBytes: blob.size,
              savedAtMs: Date.now(),
            };
            void syncUserDownloadToFirestore(actorId, rec).catch(() => {});
            setCloudDownloads((prev) => [rec, ...prev.filter((d) => d.songId !== song.id)]);
          }
          showNotice(`"${song.title}" saved inside SibaTune for offline playback.`, {
            title: 'Download Done',
            subtitle: `"${song.title}" is ready to play offline.`,
          });
        } else {
          showNotice(`"${song.title}" is not available for offline download yet.`);
        }
      } catch {
        showNotice(`Could not download "${song.title}" right now.`, {
          title: 'Download Failed',
          subtitle: 'Check your connection and try again.',
          onRetry: () => void handleDownloadSong(song),
        });
      } finally {
        setDownloadingIds((prev) => {
          const next = new Set(prev);
          next.delete(song.id);
          return next;
        });
      }
    },
    [firebaseUser, refreshOfflineMetadata, resolveDirectAudioUrl, showNotice],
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
      if (song.id.startsWith('catalog-')) {
        showNotice(`"${song.title}" is a SibaTune catalog track.`);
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

  const openAuthModal = useCallback((reason?: string) => {
    setAuthPromptReason(reason);
    setAuthModalOpen(true);
  }, []);

  const handlePublishBeat = useCallback(
    async (payload: {
      title: string;
      producer: string;
      beatPrice: BeatPriceOption;
      beatMood: BeatMoodOption;
      bpm?: number;
      coverDataUrl?: string;
      file: File;
      onProgress?: (pct: number) => void;
    }) => {
      if (!firebaseUser || !currentProfile) {
        openAuthModal('Please login or sign up before publishing a beat so buyers can message you.');
        throw new Error('Please login to publish a beat.');
      }

      const uploadedAudioUrl = await new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `/api/uploads/audio?filename=${encodeURIComponent(payload.file.name)}`);
        xhr.setRequestHeader('Content-Type', payload.file.type || 'application/octet-stream');
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && ev.total > 0) {
            payload.onProgress?.(Math.min(92, Math.max(10, Math.round((ev.loaded / ev.total) * 92))));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const parsed = JSON.parse(xhr.responseText) as {
                ok?: boolean;
                audioUrl?: string;
                error?: string;
              };
              if (parsed.ok && parsed.audioUrl) {
                resolve(parsed.audioUrl);
                return;
              }
              reject(new Error(parsed.error || 'Upload server rejected beat audio.'));
            } catch {
              reject(new Error('Invalid upload response from server.'));
            }
          } else {
            reject(new Error(`Upload failed (${xhr.status})`));
          }
        };
        xhr.onerror = () => reject(new Error('Network error uploading beat file.'));
        xhr.send(payload.file);
      });

      payload.onProgress?.(95);
      const id = `beat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newBeat: Song = {
        id,
        title: payload.title,
        artist: payload.producer,
        producers: payload.producer,
        genre: payload.beatMood,
        beatPrice: payload.beatPrice,
        bpm: payload.bpm,
        link: uploadedAudioUrl,
        pinned: false,
        coverDataUrl: payload.coverDataUrl,
        publisher: '© / SibaTune',
        releaseDate: new Date().toISOString().slice(0, 10),
        mediaType: 'music',
        isUploaded: true,
        uploaderUid: firebaseUser.uid,
        addedAt: Date.now(),
        kind: 'beat',
      };

      await saveAudioOffline(id, payload.file, payload.file.name);
      await refreshOfflineMetadata();

      if (navigator.onLine) {
        await fetch('/api/uploaded-songs', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({song: newBeat}),
        }).catch(() => {});
      }

      await publishUploadedSongToFirestore(newBeat);
      payload.onProgress?.(100);

      setBeats((prev) => {
        const next = [newBeat, ...prev.filter((b) => b.id !== id)];
        saveBeats(next);
        return next;
      });
      showNotice(`Published Beat "${newBeat.title}" (${payload.beatPrice}) on SibaTune!`);
    },
    [currentProfile, firebaseUser, openAuthModal, refreshOfflineMetadata, showNotice],
  );

  const handleOpenMessagesInbox = useCallback(() => {
    if (!firebaseUser) {
      openAuthModal('Please login to view and send producer beat messages.');
      return;
    }
    setActiveBeatChatThread(null);
    setChatModalOpen(true);
  }, [firebaseUser, openAuthModal]);

  const handleWantBeat = useCallback(
    async (beat: Song) => {
      if (!firebaseUser || !currentProfile) {
        openAuthModal('Please login or sign up to message the producer about this beat.');
        return;
      }
      if (openingChatBusy) return;
      setOpeningChatBusy(true);
      try {
        const thread = await openOrCreateBeatChat({
          beat,
          buyerProfile: currentProfile,
          profilesMap,
        });
        setActiveBeatChatThread(thread);
        setChatModalOpen(true);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Could not open producer chat right now.');
      } finally {
        setOpeningChatBusy(false);
      }
    },
    [currentProfile, firebaseUser, openAuthModal, openingChatBusy, profilesMap, showNotice],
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
      if (firebaseUser) {
        const actorId = getActorProfileId(firebaseUser);
        try {
          localStorage.setItem(`sibatune_playlists_${actorId}`, JSON.stringify(nextPlaylists));
        } catch {
          // ignore
        }
        void syncPlaylistToFirestore(actorId, newPlaylist).catch(() => {});
      } else {
        savePlaylists(nextPlaylists);
      }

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
    [firebaseUser, playlists, protectedLatestSongId, showNotice],
  );

  const handleGoogleQuickLogin = useCallback(async () => {
    setAuthLoginError(null);
    setAuthSigningIn(true);
    try {
      const result = await signInWithGoogleSmart();
      if (result.mode === 'popup' && result.user) {
        setAuthLoginError(null);
        setAuthSigningIn(false);
        showNotice('Signed in with Google!');
      } else {
        // Redirect started — keep spinner active while navigating; safety timer avoids endless spin if blocked
        window.setTimeout(() => {
          setAuthSigningIn(false);
          if (!auth.currentUser) {
            setAuthLoginError("Login didn't finish, please try again");
          }
        }, 12000);
      }
    } catch (err) {
      console.error('[SibaTune Auth] Google login error:', err);
      setAuthSigningIn(false);
      setAuthLoginError("Login didn't finish, please try again");
    }
  }, [showNotice]);

  const handleLogout = useCallback(async () => {
    try {
      await logoutFirebaseUser();
    } catch {
      // Proceed with local session cleanup even if network sign-out fails
    } finally {
      // 1. Clear auth, token, user, profile, and session data from browser storage
      clearWelcomeCompleted();
      try {
        sessionStorage.clear();
      } catch {
        // ignore storage errors
      }
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i);
          if (!key) continue;
          const lower = key.toLowerCase();
          if (
            lower.startsWith('firebase:authuser:') ||
            lower.startsWith('firebase:refreshtoken:') ||
            lower.startsWith('sibatune_loved_') ||
            lower.startsWith('sibatune_playlists_') ||
            lower.startsWith('sibatune_last_played_') ||
            lower.startsWith('sibatune_banner_') ||
            lower.startsWith('sibatune_auth') ||
            lower.startsWith('sibatune_user') ||
            lower.startsWith('sibatune_profile') ||
            lower.startsWith('sibatune_token') ||
            lower.startsWith('sibatune_session') ||
            key === 'aybullo_loved_songs_v1' ||
            key === 'aybullo_playlists_v1'
          ) {
            keysToRemove.push(key);
          }
        }
        for (const key of keysToRemove) {
          localStorage.removeItem(key);
        }
      } catch {
        // ignore storage errors
      }

      // 2. Clear current user and user-scoped data from React state completely
      setFirebaseUser(null);
      setCurrentProfile(null);
      setMyFollowingIds(new Set());
      setMyFollowerIds(new Set());
      setCloudDownloads([]);
      setLovedSongIds([]);
      setPlaylists([]);
      setLastPlayedRecord(null);
      setProfileBannerUrl('');
      setProfileHdAvatarUrl(null);
      setProfileHdBannerUrl(null);

      // 3. Stop playback cleanly
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // ignore
        }
      }
      setIsPlaying(false);

      // 4. Close Settings and all user overlays/modals
      setSettingsOpen(false);
      setEditProfileOpen(false);
      setFollowListState((prev) => ({...prev, open: false, items: []}));
      setUploadOpen(false);
      setSibaModOpen(false);
      setLyricsOpen(false);
      setCommentsSong(null);
      setShareSong(null);
      setShareCardSong(null);
      setPlaylistPickerSong(null);
      setCreatePlaylistOpen(false);
      setPremiumModalOpen(false);
      setCheckoutTarget(null);
      setBoostSongTarget(null);
      setInterstitialOpen(false);
      setAuthModalOpen(false);

      // 5. Reset navigation stack & history so Back button cannot return to authenticated screen
      setNavStack([ROOT_ROUTE]);
      if (typeof window !== 'undefined') {
        try {
          window.history.replaceState(null, '', '/');
        } catch {
          // ignore
        }
      }

      // 6. Auth gate immediately displays Welcome/Login screen when firebaseUser is null
      showNotice('Logged out.');
    }
  }, [showNotice]);

  const [profileBannerUrl, setProfileBannerUrl] = useState<string>('');
  const [profileHdAvatarUrl, setProfileHdAvatarUrl] = useState<string | null>(null);
  const [profileHdBannerUrl, setProfileHdBannerUrl] = useState<string | null>(null);

  useEffect(() => {
    const uid = currentProfile?.uid;
    if (!uid) {
      setProfileBannerUrl('');
      setProfileHdAvatarUrl(null);
      setProfileHdBannerUrl(null);
      return;
    }
    try {
      setProfileBannerUrl(localStorage.getItem(`sibatune_banner_${uid}`) || '');
    } catch {
      setProfileBannerUrl('');
    }
    let cancelled = false;
    void Promise.all([
      loadHdMediaUrl(`avatar:${uid}`),
      loadHdMediaUrl(`banner:${uid}`),
    ]).then(([avatarUrl, bannerUrl]) => {
      if (cancelled) return;
      setProfileHdAvatarUrl(avatarUrl);
      setProfileHdBannerUrl(bannerUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [currentProfile?.uid]);

  const handleSaveProfileUpdates = useCallback(
    async (updates: {
      displayName: string;
      username: string;
      bio: string;
      photoUrl: string;
      bannerUrl?: string;
      hdAvatarBlob?: Blob | null;
      hdBannerBlob?: Blob | null;
    }) => {
      if (!currentProfile) return;
      const updated = await updateMyProfile(currentProfile.uid, {
        displayName: updates.displayName,
        username: updates.username,
        bio: updates.bio,
        photoUrl: updates.photoUrl,
      });
      if (updates.hdAvatarBlob) {
        const hdUrl = await saveHdMediaBlob(`avatar:${updated.uid}`, updates.hdAvatarBlob);
        setProfileHdAvatarUrl(hdUrl);
      }
      if (updates.hdBannerBlob) {
        const hdUrl = await saveHdMediaBlob(`banner:${updated.uid}`, updates.hdBannerBlob);
        setProfileHdBannerUrl(hdUrl);
      } else if (typeof updates.bannerUrl === 'string' && !updates.bannerUrl.startsWith('blob:')) {
        setProfileBannerUrl(updates.bannerUrl);
        try {
          if (updates.bannerUrl) {
            localStorage.setItem(`sibatune_banner_${updated.uid}`, updates.bannerUrl);
          } else {
            localStorage.removeItem(`sibatune_banner_${updated.uid}`);
          }
        } catch {
          // ignore storage quota errors
        }
      }
      setCurrentProfile(updated);
      setProfilesMap((prev) => ({...prev, [updated.uid]: updated}));
      showNotice('Profile saved!');
    },
    [currentProfile, showNotice],
  );

  const handleSaveStudioStyle = useCallback(
    async (next: StudioStyleConfig, actionLabel: 'SAVE' | 'SAVE + PUBLISH') => {
      if (!isOwnerLoggedIn || !auth.currentUser) {
        showNotice('Only the verified AYBULLO owner can edit SibaTune STUDIO.');
        return;
      }
      const stamped: StudioStyleConfig = {
        ...mergeStudioStyleWithDefaults(next),
        updatedAtMs: Date.now(),
      };
      setStudioStyle(stamped);
      saveLocalStudioStyle(stamped);

      await saveStudioStyleInFirestore(stamped);

      if (navigator.onLine) {
        try {
          const token = await auth.currentUser.getIdToken();
          await fetch('/api/studio-style', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({style: stamped}),
          });
        } catch {
          // Firestore live listener remains active as primary source of truth
        }
      }

      showNotice(
        actionLabel === 'SAVE + PUBLISH'
          ? 'SibaTune STUDIO captions & styles published live to all fans!'
          : 'SibaTune STUDIO playing buttons updated live for all fans!',
      );
    },
    [isOwnerLoggedIn, showNotice],
  );

  const handleOpenProfileById = useCallback(
    (profileId: string, fallbackProfile?: SocialProfile | null) => {
      const mappedId = mapArtistIdToProfileId(profileId);
      const sp = profilesMap[mappedId] ?? fallbackProfile ?? null;
      if (sp) {
        setDynamicArtists((prev) => {
          if (
            prev.some((a) => a.id === mappedId || a.id === sp.uid) ||
            FEATURED_ARTISTS.some((a) => mapArtistIdToProfileId(a.id) === mappedId)
          ) {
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
        artistId: sp ? sp.uid : mappedId,
        videoId: null,
        beatId: null,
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
      const alreadyLoved = lovedSongIds.includes(song.id);
      const nextLoved = alreadyLoved
        ? lovedSongIds.filter((id) => id !== song.id)
        : [song.id, ...lovedSongIds];
      setLovedSongIds(nextLoved);
      const actorId = getActorProfileId(firebaseUser);
      try {
        localStorage.setItem(`sibatune_loved_${actorId}`, JSON.stringify(nextLoved));
      } catch {
        // ignore
      }

      const prevCount = loveCounts[song.id] ?? (alreadyLoved ? 1 : 0);
      const nextCount = alreadyLoved ? Math.max(0, prevCount - 1) : prevCount + 1;
      const nextCounts = {...loveCounts, [song.id]: nextCount};
      setLoveCounts(nextCounts);
      saveLoveCounts(nextCounts);

      toggleSongLikeInFirestore(song, firebaseUser.uid, getActorProfileId(firebaseUser), alreadyLoved).catch(() => {});

      showNotice(
        alreadyLoved
          ? `Removed "${song.title}" from Liked Songs.`
          : `Added "${song.title}" to Liked Songs.`,
        {
          title: alreadyLoved ? 'Removed Like' : 'Liked',
          subtitle: song.title,
        },
      );
    },
    [firebaseUser, loveCounts, lovedSongIds, openAuthModal, showNotice],
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      if (playlistId === LIKED_PLAYLIST_ID) {
        showNotice('Liked Songs updates automatically when you love or unlike songs.');
        return;
      }
      const next = playlists.filter((p) => p.id !== playlistId);
      setPlaylists(next);
      if (firebaseUser) {
        const actorId = getActorProfileId(firebaseUser);
        try {
          localStorage.setItem(`sibatune_playlists_${actorId}`, JSON.stringify(next));
        } catch {
          // ignore
        }
        void deletePlaylistFromFirestore(actorId, playlistId).catch(() => {});
      } else {
        savePlaylists(next);
      }
      if (activePlaylistId === playlistId) {
        replaceCurrentRoute((cur) => ({...cur, playlistId: null}));
      }
      if (playingPlaylistId === playlistId) {
        setPlayingPlaylistId(null);
      }
      showNotice('Playlist deleted.');
    },
    [activePlaylistId, firebaseUser, playingPlaylistId, playlists, replaceCurrentRoute, showNotice],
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

  const handleSaveLyrics = useCallback(
    (songId: string, lyrics: string, syncedLyrics?: SyncedLyricLine[], language?: string) => {
      const next = saveSongLyrics(songId, lyrics);
      setLyricsMap(next);
      if (syncedLyrics && syncedLyrics.length > 0) {
        setSyncedLyricsMap((prev) => ({...prev, [songId]: syncedLyrics}));
      }
      if (language) {
        setLanguageMap((prev) => ({...prev, [songId]: language}));
      }
      const target = allPlayableTracks.find((s) => s.id === songId);
      if (target && syncedLyrics) {
        void updateSongSyncedLyricsInFirestore(
          target,
          lyrics,
          syncedLyrics,
          language || target.language || 'English',
        ).catch(() => {});
      }
      showNotice(syncedLyrics?.length ? 'Live karaoke lyrics synced & saved!' : 'Lyrics saved offline on device.');
    },
    [allPlayableTracks, showNotice],
  );

  const handleSongPublished = useCallback(
    async (newSong: Song) => {
      setAddedSongs((prev) => {
        const next = [newSong, ...prev.filter((s) => s.id !== newSong.id)];
        saveUserAddedSongs(next);
        return next;
      });
      if (newSong.lyrics) {
        setLyricsMap((prev) => saveSongLyrics(newSong.id, newSong.lyrics!));
      }
      if (newSong.syncedLyrics && newSong.syncedLyrics.length > 0) {
        setSyncedLyricsMap((prev) => ({...prev, [newSong.id]: newSong.syncedLyrics!}));
      }
      if (newSong.language) {
        setLanguageMap((prev) => ({...prev, [newSong.id]: newSong.language!}));
      }
      await refreshOfflineMetadata();

      const release: NewReleaseInfo = {
        id: newSong.id,
        kind: 'song',
        title: newSong.title,
        artist: newSong.artist,
        coverDataUrl: newSong.coverDataUrl,
        createdAt: Date.now(),
      };
      setLatestRelease(release);
      saveLatestReleaseLocal(release);
      void broadcastNewRelease(release).catch(() => {});
      showNotice(`Uploaded "${newSong.title}" to SibaTune!`);
    },
    [refreshOfflineMetadata, showNotice],
  );

  const handleRemoveOfflineDownload = useCallback(
    async (songId: string) => {
      await deleteOfflineAudio(songId).catch(() => {});
      await refreshOfflineMetadata();
      setCloudDownloads((prev) => prev.filter((d) => d.songId !== songId));
      if (firebaseUser) {
        void removeUserDownloadFromFirestore(getActorProfileId(firebaseUser), songId).catch(() => {});
      }
      showNotice('Removed download from offline library.');
    },
    [firebaseUser, refreshOfflineMetadata, showNotice],
  );

  const handleDeleteAllOfflineDownloads = useCallback(async () => {
    const ids = Array.from(offlineMeta.keys());
    for (const id of ids) {
      await deleteOfflineAudio(id).catch(() => {});
      if (firebaseUser) {
        void removeUserDownloadFromFirestore(getActorProfileId(firebaseUser), id).catch(() => {});
      }
    }
    setCloudDownloads([]);
    await refreshOfflineMetadata();
    showNotice('Cleared all offline downloads.');
  }, [firebaseUser, offlineMeta, refreshOfflineMetadata, showNotice]);

  const handleAddSongToExistingPlaylist = useCallback(
    (playlistId: string, song: Song) => {
      if (protectedLatestSongId && song.id === protectedLatestSongId) {
        showNotice("This is Aybullo's Latest - Cannot add to playlist");
        return;
      }
      const next = playlists.map((pl) => {
        if (pl.id !== playlistId) return pl;
        if (pl.songIds.includes(song.id)) return pl;
        const updated = {...pl, songIds: [...pl.songIds, song.id]};
        if (firebaseUser) {
          void syncPlaylistToFirestore(getActorProfileId(firebaseUser), updated).catch(() => {});
        }
        return updated;
      });
      setPlaylists(next);
      if (firebaseUser) {
        const actorId = getActorProfileId(firebaseUser);
        try {
          localStorage.setItem(`sibatune_playlists_${actorId}`, JSON.stringify(next));
        } catch {
          // ignore
        }
      } else {
        savePlaylists(next);
      }
      setPlaylistPickerSong(null);
      void incrementSongCounterField(song, 'playlistAddsCount')
        .then((count) => {
          setSongStatsMap((prev) => ({
            ...prev,
            [song.id]: {
              ...(prev[song.id] || {
                songId: song.id,
                title: song.title,
                artist: song.artist,
                artistProfileId: OWNER_PROFILE_ID,
                plays: songPlaysMap[song.id] ?? 0,
                likesCount: loveCounts[song.id] ?? 0,
              }),
              playlistAddsCount: count,
            },
          }));
        })
        .catch(() => {});
      showNotice(`Added "${song.title}" to playlist!`, {
        title: 'Added to Playlist',
        subtitle: song.title,
      });
    },
    [firebaseUser, loveCounts, playlists, protectedLatestSongId, showNotice, songPlaysMap],
  );

  const handleReupSong = useCallback(
    (song: Song) => {
      if (!firebaseUser) {
        openAuthModal('Sign in to re-up songs.');
        return;
      }
      setSongStatsMap((prev) => ({
        ...prev,
        [song.id]: {
          ...(prev[song.id] || {
            songId: song.id,
            title: song.title,
            artist: song.artist,
            artistProfileId: OWNER_PROFILE_ID,
            plays: songPlaysMap[song.id] ?? 0,
            likesCount: loveCounts[song.id] ?? 0,
          }),
          reupsCount: (prev[song.id]?.reupsCount ?? 0) + 1,
        },
      }));
      void incrementSongCounterField(song, 'reupsCount').catch(() => {});
      showNotice(`Re-Upped "${song.title}"!`);
    },
    [firebaseUser, loveCounts, openAuthModal, showNotice, songPlaysMap],
  );

  const handleReportSong = useCallback(
    async (song: Song, reason: string) => {
      await submitReportToFirestore({
        kind: 'content_report',
        targetId: song.id,
        reason,
      }).catch(() => {});
      showNotice('Content report submitted. Thank you for protecting SibaTune.');
    },
    [showNotice],
  );

  // Parse deep links (/song/[slug]?song=ID or /?song=ID) once on initial catalog ready
  useEffect(() => {
    if (deepLinkHandledRef.current || allPlayableTracks.length === 0) return;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paramSongId = params.get('song');
    const pathMatch = window.location.pathname.match(/^\/song\/([^/?]+)/i);
    if (!paramSongId && !pathMatch) {
      deepLinkHandledRef.current = true;
      return;
    }
    const pathSlug = pathMatch ? decodeURIComponent(pathMatch[1]).toLowerCase() : '';
    const target =
      (paramSongId && allPlayableTracks.find((s) => s.id === paramSongId)) ||
      (pathSlug &&
        (allPlayableTracks.find((s) => buildSongSlug(s.title) === pathSlug) ||
          allPlayableTracks.find((s) =>
            `${s.artist}-${s.title}`
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .includes(pathSlug),
          )));
    deepLinkHandledRef.current = true;
    if (target) {
      setCurrentSongId(target.id);
      navigateForward((cur) => ({...cur, nowPlaying: true}));
    }
  }, [allPlayableTracks, navigateForward]);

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
    if (activeTab === 'library' && librarySection === 'videos') {
      setAddModalMode('video');
      setAddModalOpen(true);
    } else if (activeTab === 'library' && librarySection === 'beats') {
      setAddModalMode('beat');
      setAddModalOpen(true);
    } else {
      setUploadInitialMediaType('music');
      setUploadOpen(true);
    }
  };

  const handleOpenSongLyrics = (target: Song) => {
    setLyricsSongId(target.id);
    setLyricsOpen(true);
  };

  const isDetailSubpage =
    Boolean(openedArtist) ||
    Boolean(openedVideo) ||
    Boolean(openedBeat) ||
    currentRoute.makhedamaPageOpen;

  const isHomeRoot = activeTab === 'home' && !isDetailSubpage;
  const isSearchPage = activeTab === 'search' && !isDetailSubpage;
  const showPlayerBar =
    Boolean(currentSong) || (activeTab === 'library' && !isDetailSubpage);

  const headerTitle = openedArtist
    ? openedArtist.name
    : openedVideo
      ? 'Video'
      : openedBeat
        ? openedBeat.title
        : currentRoute.makhedamaPageOpen
          ? 'MAKHEDAMA'
          : activeTab === 'library' && openedPlaylist
            ? openedPlaylist.name
            : TAB_TITLES[activeTab];

  const renderRowsList = (items: Song[], playlistContextId: string | null = null) => (
    <div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[20px] border border-[#1E1E1E] bg-[#0A0A0A] px-6 py-10 text-center">
          <img
            src={SIBATUNE_FEATHER_TRANSPARENT}
            alt="SibaTune"
            className="h-14 w-14 object-contain opacity-90"
          />
          <p className="font-numbers mt-3 text-[16px] font-bold text-white">
            {librarySection === 'downloads' ? 'No downloaded songs yet' : 'No songs yet'}
          </p>
          <p className="mt-1 text-[12px] text-[#8E8E93]">
            {librarySection === 'downloads'
              ? 'Tap Download on any song to save it offline.'
              : 'Uploaded music will appear here automatically.'}
          </p>
          {activeTab === 'library' && librarySection !== 'all' && (
            <button
              type="button"
              onClick={() => replaceCurrentRoute((cur) => ({...cur, librarySection: 'all'}))}
              className="mt-4 min-h-[40px] rounded-full bg-[#FFC107] px-5 py-1.5 text-xs font-black uppercase tracking-wider text-black"
            >
              Show All Library
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((song, index) => {
            const isLoved = likedSongsIdSet.has(song.id);
            const loveCount = loveCounts[song.id] ?? (isLoved ? 1 : 0);
            const isProtectedLatest = song.id === protectedLatestSongId;
            const songLyricsText = lyricsMap[song.id];
            const hasLyricsFlag = Boolean(
              (songLyricsText && songLyricsText.trim()) ||
                (song.syncedLyrics && song.syncedLyrics.length > 0),
            );
            const myActorId = firebaseUser ? getActorProfileId(firebaseUser) : null;
            const userOwnsSong = Boolean(
              (myActorId && song.uploaderUid === myActorId) ||
                song.id.startsWith('user-') ||
                song.id.startsWith('beat-') ||
                isOwnerLoggedIn,
            );
            const showBoost = Boolean(
              (myActorId && song.uploaderUid === myActorId) ||
                song.id.startsWith('user-') ||
                song.id.startsWith('beat-') ||
                isOwnerLoggedIn,
            );
            const isBoosted = Boolean(
              boostsMap[song.id] && boostsMap[song.id].boostedUntilMs > nowMs,
            );
            const activeAccountKey = firebaseUser?.uid || '';
            const isPremAccount = Boolean(
              activeAccountKey && getActivePremium(activeAccountKey, nowMs),
            );
            return (
              <div key={song.id}>
                <SongRow
                  song={song}
                  index={index}
                  isActive={currentSongId === song.id}
                  isPlaying={isPlaying}
                  isDownloading={downloadingIds.has(song.id)}
                  isLoved={isLoved}
                  loveCount={loveCount}
                  playCount={songPlaysMap[song.id] ?? 0}
                  hasLyrics={hasLyricsFlag}
                  canDelete={userOwnsSong}
                  isBoosted={isBoosted}
                  isOwnSong={showBoost}
                  artistVerified={verifiedArtistNames.has(song.artist.toLowerCase())}
                  isLatestDrop={isProtectedLatest}
                  likeColor={studioStyle.buttons.likeColor}
                  likeAnimation={studioStyle.buttons.likeAnimation}
                  nowMs={nowMs}
                  offlineInfo={offlineMeta.get(song.id)}
                  onPlay={(target) => {
                    if (target.id !== currentSongId) {
                      recordAdSongStep();
                    }
                    playSong(target, playlistContextId);
                  }}
                  onToggleLove={handleToggleLove}
                  onDownload={handleDownloadSong}
                  onOpenLyrics={handleOpenSongLyrics}
                  onOpenComments={(target) => setCommentsSong(target)}
                  onOpenBeat={handleOpenBeatDetail}
                  onBoost={(target) => setBoostSongTarget(target)}
                  onShare={(target) => setShareSong(target)}
                  onReport={(target) =>
                    void handleReportSong(target, 'Reported via SibaMenu')
                  }
                  onDelete={handleDeleteSong}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const popularSearchTags = useMemo(() => {
    const tags = new Set<string>();
    for (const s of allPlayableTracks) {
      if (s.genre && s.genre.trim().length > 1 && s.genre.trim().length <= 22) {
        tags.add(s.genre.trim());
      }
      if (tags.size >= 8) break;
    }
    if (tags.size < 4) {
      for (const g of ['Amapiano', 'Hip Hop', 'Afro House', 'Afrobeats', 'Gospel', 'RnB']) {
        tags.add(g);
      }
    }
    return Array.from(tags).slice(0, 8);
  }, [allPlayableTracks]);

  const popularRadioCards = useMemo(
    () => [
      {
        id: 'artist-aybullo',
        name: 'AYBULLO',
        subtitle: "AYBULLO, Nombuso, BAB'LUSIBA",
        bgColor: '#F5BE3F',
        imageUrl: profilesMap[OWNER_PROFILE_ID]?.photoUrl || MAKHEDAMA_COVER_URL,
        track: songs[0] ?? homeCatalogTracks[0],
      },
      {
        id: 'artist-nombuso',
        name: 'Nombuso',
        subtitle: 'Nombuso, AYBULLO, Udlala Ngam',
        bgColor: '#D49818',
        imageUrl: udlalaNgamCover,
        track: songs.find((s) => s.id === 'bablusiba-udlala-ngam') ?? songs[0],
      },
      {
        id: 'artist-bablusiba',
        name: "BAB'LUSIBA",
        subtitle: 'Imali, Ke Spikirikiri, Asinavalo',
        bgColor: '#FF8A65',
        imageUrl: profilesMap['artist-bablusiba']?.photoUrl || udlalaNgamCover,
        track: songs.find((s) => s.id === 'bablusiba-imali') ?? songs[1] ?? songs[0],
      },
      {
        id: 'artist-makhedama',
        name: 'MAKHEDAMA',
        subtitle: 'AYBULLO · Upcoming Album Radio',
        bgColor: '#A78BFA',
        imageUrl: MAKHEDAMA_COVER_URL,
        track: homeCatalogTracks.find((s) => s.id === 'catalog-jesu-wema-nami') ?? songs[0],
      },
    ],
    [homeCatalogTracks, profilesMap, songs],
  );

  const udlalaNgamSong = useMemo(
    () =>
      songs.find((s) => s.id === 'bablusiba-udlala-ngam') ??
      homeCatalogTracks.find((s) => s.title.toLowerCase().includes('udlala ngam')) ??
      activeLatestSong,
    [activeLatestSong, homeCatalogTracks, songs],
  );

  const jesuWemaRowSong = useMemo(() => {
    if (homeCategoryFilter === 'audiobook') {
      return homeFilteredTracks[0] ?? null;
    }
    return (
      homeCatalogTracks.find((s) => s.id === 'catalog-jesu-wema-nami') ??
      homeFilteredTracks[0] ??
      null
    );
  }, [homeCatalogTracks, homeCategoryFilter, homeFilteredTracks]);



  // Hard authentication gate: nobody can access Home, Search, Library, Profile, or playback without signing in
  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-white">
        {!splashDone && (
          <ElectricSplash
            albumTitle="AMAPIANO • HIP HOP • AFRO HOUSE"
            artistName="AYBULLO"
            onFinished={() => setSplashDone(true)}
          />
        )}

        {splashDone && authReady && (
          <WelcomeScreen
            loading={authSigningIn}
            errorMessage={authLoginError}
            onGoogleLogin={() => {
              void handleGoogleQuickLogin();
            }}
            onRetryGoogle={() => {
              void handleGoogleQuickLogin();
            }}
            onEmailLogin={() => {
              setAuthLoginError(null);
              openAuthModal('Sign in or create your SibaTune account.');
            }}
          />
        )}

        <AuthModal
          isOpen={authModalOpen}
          promptReason={authPromptReason}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={(msg) => showNotice(msg)}
        />

        <PremiumToast
          toast={notice}
          onDismiss={() => setNotice(null)}
          durationMs={4000}
        />
      </div>
    );
  }

  if (openedAudiobook) {
    return (
      <>
        <AudiobookPaperPlayer
          key={openedAudiobook.id}
          book={openedAudiobook}
          isNotified={notifyIds.has(openedAudiobook.id)}
          waitingCount={waitlistCounts[openedAudiobook.id] ?? 0}
          onBack={() => setOpenedAudiobook(null)}
          onToggleNotify={(b) => {
            void handleToggleUpcomingNotify(b.id, b.title);
          }}
          onNotice={(msg) => showNotice(msg)}
        />
        <PremiumToast
          toast={notice}
          onDismiss={() => setNotice(null)}
          durationMs={4000}
        />
      </>
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#0A0A0A] text-white ${showPlayerBar ? 'pb-48 sm:pb-44' : 'pb-28'}`}
    >
      {!splashDone && (
        <ElectricSplash
          albumTitle="AMAPIANO • HIP HOP • AFRO HOUSE"
          artistName="AYBULLO"
          onFinished={() => setSplashDone(true)}
        />
      )}

      <SongLoadFlash active={isLoadingAudio} title={currentSong?.title} />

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
          // REAL PLAYS: Count 1 play per user ONLY after 30s OR 50% listened
          if (currentSong && el.currentTime > 0) {
            const totalDur =
              Number.isFinite(el.duration) && el.duration > 0
                ? el.duration
                : currentSong.durationSec || 0;
            if (el.currentTime >= 30 || (totalDur > 0 && el.currentTime >= totalDur * 0.5)) {
              incrementSongPlayStats(currentSong);
            }
          }
          if (currentSong && el.currentTime > 0 && Date.now() - lastSavedPosRef.current > 2500) {
            lastSavedPosRef.current = Date.now();
            const rec = {
              songId: currentSong.id,
              positionSec: el.currentTime,
              durationSec: Number.isFinite(el.duration) ? el.duration : currentSong.durationSec || 0,
              updatedAt: Date.now(),
            };
            setLastPlayedRecord(rec);
            if (firebaseUser) {
              try {
                localStorage.setItem(
                  `sibatune_last_played_${getActorProfileId(firebaseUser)}`,
                  JSON.stringify(rec),
                );
              } catch {
                // ignore
              }
            }
          }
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
        onWaiting={() => {
          setIsLoadingAudio(true);
        }}
        onStalled={() => {
          setIsLoadingAudio(true);
        }}
        onCanPlay={() => {
          setIsLoadingAudio(false);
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

      {/* TOP BAR: Exact 56px Pure #0A0A0A Header */}
      {!isDetailSubpage ? (
        <header className="sticky top-0 z-30 bg-[#0A0A0A]">
          <div className="mx-auto max-w-xl px-5">
            {/* Top Row: [Gold Feather Circle + SibaTune (+ Crown if Premium)] | [UploadCloud, Settings, Profile Pic (+ Crown badge if Premium)] */}
            {(() => {
              const isUserPremium = Boolean(
                firebaseUser?.uid && monetizationTick >= 0 && getActivePremium(firebaseUser.uid, nowMs),
              );
              const headerAvatarUrl =
                profileHdAvatarUrl || currentProfile?.photoUrl || firebaseUser?.photoURL || '';
              return (
                <div className="flex h-[56px] items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenedAudiobook(null);
                      handleSelectBottomTab('home');
                    }}
                    aria-label="SibaTune Home"
                    className="flex min-w-0 items-center gap-2 text-left transition active:opacity-80"
                  >
                    <FlatFeatherMark
                      title="SibaTune"
                      className="h-9 w-9 shrink-0 rounded-full"
                    />
                    <span className="truncate text-[22px] font-bold leading-none tracking-tight">
                      <span className="text-white">Siba</span>
                      <span className="gold-title-gradient">Tune</span>
                    </span>
                    {isUserPremium && (
                      <span
                        aria-label="Premium member"
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full siba-gold-gradient text-black"
                      >
                        <Crown className="h-3.5 w-3.5 fill-black" strokeWidth={2} />
                      </span>
                    )}
                  </button>

                  <div className="flex shrink-0 items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadInitialMediaType('music');
                        setUploadOpen(true);
                      }}
                      aria-label="Upload"
                      className="flex h-8 w-8 items-center justify-center text-white transition hover:text-[#D4AF37] active:scale-95"
                    >
                      <UploadCloud className="h-6 w-6" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      aria-label="Settings"
                      className="flex h-8 w-8 items-center justify-center text-white transition hover:text-[#D4AF37] active:scale-95"
                    >
                      <SettingsIcon className="h-6 w-6" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectBottomTab('profile')}
                      aria-label="Profile"
                      className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161616] ring-1 ring-white/15 transition hover:ring-white/35 active:scale-95"
                    >
                      {headerAvatarUrl ? (
                        <img
                          src={headerAvatarUrl}
                          alt={currentProfile?.displayName || 'Profile'}
                          className="h-full w-full rounded-full object-cover object-top"
                        />
                      ) : (
                        <UserIcon className="h-5 w-5 text-[#9E9EA6]" strokeWidth={1.75} />
                      )}
                      {isUserPremium && (
                        <span
                          aria-label="Premium badge"
                          className="siba-gold-gradient absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#0A0A0A] text-black"
                        >
                          <Crown className="h-2.5 w-2.5 fill-black" strokeWidth={2.2} />
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Home: Inline 4s collapsing greeting (once per period/day) + persistent Province pill + Genre chips */}
            {isHomeRoot && (
              <div className="space-y-3 pb-3 pt-1">
                {greetingPill && (
                  <div
                    aria-live="polite"
                    className={`overflow-hidden transition-all duration-400 ease-out ${
                      greetingPill.fading
                        ? 'max-h-0 opacity-0 -mb-3'
                        : 'max-h-12 opacity-100'
                    }`}
                  >
                    <h1 className="truncate text-[28px] font-bold leading-tight tracking-tight text-white">
                      {greetingPill.text}
                    </h1>
                  </div>
                )}

                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setProvincePickerOpen(true)}
                    aria-label={`Change province, currently ${userProvince}`}
                    className="inline-flex h-[32px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#161616] px-3.5 text-[12px] font-medium text-white transition hover:bg-[#222222] active:scale-95"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9E9EA6]" strokeWidth={1.75} />
                    <span>{userProvince}</span>
                  </button>
                </div>

                <div
                  role="tablist"
                  aria-label="Home Genres"
                  className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {HOME_GENRE_PILLS.map((genre) => {
                    const isActive =
                      genre === 'All'
                        ? !activeGenreFilter && homeCategoryFilter === 'all'
                        : activeGenreFilter === genre;
                    return (
                      <button
                        key={genre}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => {
                          if (genre === 'All') {
                            setHomeCategoryFilter('all');
                            setActiveGenreFilter(null);
                            setActiveAudiobookCategory(null);
                          } else {
                            setHomeCategoryFilter('all');
                            setActiveGenreFilter((prev) => (prev === genre ? null : genre));
                          }
                        }}
                        className={`inline-flex h-[36px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 text-[13px] leading-none transition active:scale-95 ${
                          isActive
                            ? 'siba-gold-gradient font-semibold text-black'
                            : 'bg-[#161616] font-medium text-white hover:bg-[#222222]'
                        }`}
                      >
                        {genre}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Discover Page Title + Pill Search Bar */}
            {isSearchPage && (
              <div className="space-y-3 pb-3 pt-1">
                <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">
                  Discover
                </h1>
                <HomePillSearch
                  value={searchQuery}
                  autoFocus
                  placeholder={
                    isOnline
                      ? 'Search songs, audiobooks, artists, authors...'
                      : 'You are offline. Tap to search your downloads'
                  }
                  onChange={handleSearchInputChange}
                  onSubmit={handlePillSearchSubmit}
                />
              </div>
            )}
          </div>
        </header>
      ) : (
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#0A0A0A] px-5 py-2">
          <div className="mx-auto flex h-[44px] max-w-xl items-center justify-between gap-2">
            <div className="flex min-w-[48px] items-center">
              <button
                type="button"
                onClick={handleGoBack}
                aria-label="Go back"
                title="Back"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#161616] text-white transition hover:bg-[#222222] active:scale-95"
              >
                <ArrowLeft className="h-6 w-6" strokeWidth={1.75} />
              </button>
            </div>

            <span className="truncate text-[16px] font-bold tracking-wide text-white">
              {headerTitle}
            </span>

            <div className="flex min-w-[48px] items-center justify-end">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Settings"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#161616] text-white transition hover:bg-[#222222] active:scale-95"
              >
                <SettingsIcon className="h-6 w-6" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Premium Floating Glass Notification Toast */}
      <PremiumToast
        toast={notice}
        onDismiss={() => setNotice(null)}
        durationMs={4000}
      />

      <main className="mx-auto max-w-xl px-5 pt-2">

        {/* DETAIL OVERLAY ROUTES: Artist / Video / Beat / MAKHEDAMA */}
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
                hdAvatarUrl={isOwnProfile ? profileHdAvatarUrl : null}
                songs={openedArtistSongs}
                videos={openedArtistVideos}
                currentSongId={currentSongId}
                isPlaying={isPlaying}
                downloadingIds={downloadingIds}
                likedSongsIdSet={likedSongsIdSet}
                loveCounts={loveCounts}
                songPlaysMap={songPlaysMap}
                isFollowing={myFollowingIds.has(resolvedProfile.uid)}
                followsMe={myFollowerIds.has(resolvedProfile.uid)}
                followBusy={followBusy}
                isOwnProfile={isOwnProfile}
                protectedLatestSongId={protectedLatestSongId}
                likeColor={studioStyle.buttons.likeColor}
                likeAnimation={studioStyle.buttons.likeAnimation}
                nowMs={nowMs}
                offlineMeta={offlineMeta}
                onToggleFollow={() => handleToggleFollowProfile(resolvedProfile)}
                onOpenEditProfile={() => setEditProfileOpen(true)}
                onOpenFollowList={(kind) => handleOpenFollowList(resolvedProfile, kind)}
                onPlaySong={(song) => openSongView(song, null)}
                onToggleLove={handleToggleLove}
                onDownload={handleDownloadSong}
                onOpenLyrics={handleOpenSongLyrics}
                onOpenComments={(target) => setCommentsSong(target)}
                onOpenBeat={handleOpenBeatDetail}
                onDeleteSong={handleDeleteSong}
                onOpenVideo={handleOpenVideoDetail}
                onOpenMakhedama={handleOpenMakhedamaPage}
              />
            );
          })()
        ) : openedVideo ? (
          <VideoDetailView video={openedVideo} />
        ) : openedBeat ? (
          <BeatDetailView
            beat={openedBeat}
            isActive={currentSongId === openedBeat.id}
            isPlaying={isPlaying}
            isDownloading={downloadingIds.has(openedBeat.id)}
            isDownloaded={offlineMeta.has(openedBeat.id)}
            chatBusy={openingChatBusy}
            onTogglePlayBeat={(beat) => playSong(beat, null)}
            onDownloadBeat={handleDownloadSong}
            onWantBeat={handleWantBeat}
          />
        ) : currentRoute.makhedamaPageOpen ? (
          <div>
            <MakhedamaAlbumSection
              studioStyle={studioStyle}
              item={openedComingSoonItem ?? undefined}
              isNotified={notifyIds.has(openedComingSoonItem?.id ?? 'makhedama-album')}
              waitingCountOverride={
                waitlistCounts[openedComingSoonItem?.id ?? 'makhedama-album'] ?? 0
              }
              onToggleNotify={(id) => {
                void handleToggleUpcomingNotify(id, openedComingSoonItem?.title || 'MAKHEDAMA');
              }}
              onBack={() => {
                setOpenedComingSoonItem(null);
                popRouteDirect();
              }}
              onShare={(title, artist) => {
                const shareText = `${title} by ${artist} — Coming Soon on SibaTune`;
                if (navigator.share) {
                  void navigator.share({title, text: shareText}).catch(() => {});
                } else if (navigator.clipboard) {
                  void navigator.clipboard.writeText(shareText).catch(() => {});
                  showNotice('Share link copied.');
                }
              }}
              onLockedTrackTap={handleLockedTrackTap}
              onAlbumReleased={handleMakhedamaReleased}
            />
            <div aria-hidden="true" className="h-16" />
          </div>
        ) : (
          <>
            {/* HOME PAGE — ALL | MUSIC | AUDIOBOOKS */}
            {activeTab === 'home' &&
              (!isOnline ? (
                <OfflineOverlay
                  downloads={offlineSongsList}
                  currentSongId={currentSongId}
                  isPlaying={isPlaying}
                  checking={checkingOnline}
                  onRetry={() => {
                    void checkConnectivity().then((ok) => {
                      if (ok) showNotice('Back online!');
                    });
                  }}
                  onPlaySong={(song) => playSong(song, null)}
                  onTogglePlay={handleTogglePlay}
                  onPrevious={handlePrevious}
                  onNext={handleNext}
                />
              ) : (() => {
                const basePool = homeFilteredTracks.filter((s) => s.kind !== 'beat');
                const pool = basePool.filter((s) => !(s.releaseAtMs && s.releaseAtMs > nowMs));
                const releasedAudiobooks = homeCatalogTracks.filter(
                  (s) =>
                    s.mediaType === 'audiobook' &&
                    (!s.isArchived || canManageAudiobook(s)) &&
                    !(s.releaseAtMs && s.releaseAtMs > nowMs) &&
                    (!activeAudiobookCategory ||
                      (s.category || s.genre || '').toLowerCase() ===
                        activeAudiobookCategory.toLowerCase()),
                );

                const scheduledUpcoming: ComingSoonItem[] = allPlayableTracks
                  .filter((s) => Boolean(s.releaseAtMs && s.releaseAtMs > nowMs))
                  .map((s) => ({
                    id: `song-${s.id}`,
                    title: s.title,
                    artist: s.author || s.artist,
                    coverDataUrl: s.coverDataUrl,
                    genre: s.category || s.genre || '',
                    category: s.category,
                    narrator: s.narrator,
                    previewAudioUrl: s.previewAudioUrl,
                    chapterCount: s.chapters?.length,
                    releaseAtMs: s.releaseAtMs!,
                    releaseLabel: s.releaseDate || '',
                    trackCount: s.chapters?.length || 1,
                    tracks: [{number: 1, title: s.title}],
                    baseWaiting: waitlistCounts[`song-${s.id}`] ?? 0,
                    kind: s.mediaType === 'audiobook' ? ('audiobook' as const) : ('song' as const),
                  }));

                const makhedamaTargetMs = getMakhedamaTargetTimestamp();
                const makhedamaItem: ComingSoonItem = {
                  id: 'makhedama-album',
                  title: 'MAKHEDAMA',
                  artist: 'AYBULLO',
                  coverDataUrl: DEFAULT_MAKHEDAMA_COVER,
                  genre: 'Audiobook',
                  category: 'Story',
                  releaseAtMs: makhedamaTargetMs,
                  releaseLabel: 'Upcoming Audiobook',
                  trackCount: 18,
                  baseWaiting: waitlistCounts['makhedama-album'] ?? 0,
                  kind: 'audiobook',
                };

                // When MAKHEDAMA releases, it automatically moves into Released Audiobooks with the exact same book cover
                const makhedamaReleasedSong: Song | null =
                  makhedamaTargetMs <= nowMs
                    ? {
                        id: 'makhedama-album',
                        title: 'MAKHEDAMA',
                        artist: 'AYBULLO',
                        author: 'AYBULLO',
                        link: '',
                        pinned: false,
                        mediaType: 'audiobook',
                        category: 'Story',
                        genre: 'Audiobook',
                        isPremiumOnly: true,
                        durationSec: 18 * 5 * 60,
                        releaseAtMs: makhedamaTargetMs,
                        addedAt: makhedamaTargetMs,
                        chapters: Array.from({length: 18}, (_, idx) => ({
                          id: `makhedama-ch-${idx + 1}`,
                          number: idx + 1,
                          title: `Chapter ${idx + 1}`,
                          durationSec: 300,
                          audioUrl: '',
                        })),
                      }
                    : null;

                const allReleasedAudiobooks: Song[] = [
                  ...(makhedamaReleasedSong &&
                  (!activeAudiobookCategory ||
                    activeAudiobookCategory.toLowerCase() === 'story') &&
                  !releasedAudiobooks.some((b) => b.id === 'makhedama-album')
                    ? [makhedamaReleasedSong]
                    : []),
                  ...releasedAudiobooks,
                ];

                const upcomingAudiobooks: ComingSoonItem[] = [
                  ...(makhedamaTargetMs > nowMs ? [makhedamaItem] : []),
                  ...scheduledUpcoming.filter((i) => i.kind === 'audiobook'),
                ]
                  .sort((a, b) => a.releaseAtMs - b.releaseAtMs)
                  .slice(0, 5);

                const handlePreviewMissing = (item: ComingSoonItem) => {
                  showNotice(
                    `No voice preview audio file has been uploaded for ${item.title} yet.`,
                  );
                };

                const openAudiobookItem = (book: Song) => {
                  if (audioRef.current) {
                    audioRef.current.pause();
                  }
                  setIsPlaying(false);
                  setOpenedAudiobook(book);
                };

                const openUpcomingAudiobookDirect = (item: ComingSoonItem) => {
                  if (audioRef.current) {
                    audioRef.current.pause();
                  }
                  setIsPlaying(false);
                  const matchedReal =
                    allPlayableTracks.find((s) => `song-${s.id}` === item.id) ??
                    allPlayableTracks.find(
                      (s) =>
                        s.mediaType === 'audiobook' &&
                        s.title.trim().toLowerCase() === item.title.trim().toLowerCase(),
                    );
                  const bookData: Song = matchedReal
                    ? {
                        ...matchedReal,
                        releaseAtMs: matchedReal.releaseAtMs ?? item.releaseAtMs,
                        previewAudioUrl: matchedReal.previewAudioUrl ?? item.previewAudioUrl,
                        coverDataUrl: matchedReal.coverDataUrl ?? item.coverDataUrl,
                      }
                    : {
                        id: item.id,
                        title: item.title,
                        artist: item.artist,
                        author: item.artist,
                        link: '',
                        pinned: false,
                        coverDataUrl: item.coverDataUrl,
                        mediaType: 'audiobook',
                        category:
                          item.category === 'Story' ||
                          item.category === 'Motivation' ||
                          item.category === 'History' ||
                          item.category === 'Comedy'
                            ? (item.category as AudiobookCategory)
                            : undefined,
                        genre: item.genre || 'Audiobook',
                        releaseAtMs: item.releaseAtMs,
                        previewAudioUrl: item.previewAudioUrl,
                        isPremiumOnly: item.id === 'makhedama-album',
                        addedAt: Date.now(),
                        chapters: Array.from(
                          {length: item.chapterCount || item.trackCount || 1},
                          (_, idx) => ({
                            id: `${item.id}-ch-${idx + 1}`,
                            number: idx + 1,
                            title: `Chapter ${idx + 1}`,
                            audioUrl: '',
                          }),
                        ),
                      };
                  setOpenedAudiobook(bookData);
                };

                // HOME -> AUDIOBOOKS TAB (locked to attached picture)
                if (homeCategoryFilter === 'audiobook') {
                  return (
                    <div className="space-y-6 pt-2 pb-6">
                      <UpcomingAudiobookCarousel
                        heading="Upcoming Audiobooks"
                        items={upcomingAudiobooks}
                        waitlistCounts={waitlistCounts}
                        notifiedIds={notifyIds}
                        autoSlide
                        onOpenItem={openUpcomingAudiobookDirect}
                        onToggleNotify={(item) => {
                          void handleToggleUpcomingNotify(item.id, item.title);
                        }}
                        onPreviewMissing={handlePreviewMissing}
                      />

                      <ReleasedAudiobooksGrid
                        heading="Released Audiobooks"
                        audiobooks={allReleasedAudiobooks}
                        onPlayAudiobook={openAudiobookItem}
                        canManageBook={canManageAudiobook}
                        onEditAudiobook={(book) => setEditingAudiobook(book)}
                        onToggleArchiveAudiobook={(book) => {
                          void handleToggleArchiveAudiobook(book);
                        }}
                        onRequestDeleteAudiobook={(book) => setDeletingAudiobook(book)}
                      />
                    </div>
                  );
                }

                // HOME -> PODCASTS TAB
                if (homeCategoryFilter === 'podcast') {
                  return (
                    <div className="space-y-6 pt-2 pb-6">
                      <h2 className="text-[19px] font-bold tracking-tight text-white">
                        Podcasts
                      </h2>
                      {pool.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-[18px] border border-[#2C2A25] bg-[#11110F] px-6 py-12 text-center">
                          <img
                            src={SIBATUNE_FEATHER_TRANSPARENT}
                            alt="SibaTune"
                            className="h-14 w-14 object-contain opacity-90"
                          />
                          <p className="mt-3 text-[16px] font-bold text-white">
                            No podcasts yet
                          </p>
                          <p className="mt-1 text-[12px] text-[#8E8E93]">
                            New podcast episodes will show up here when published.
                          </p>
                        </div>
                      ) : (
                        renderRowsList(pool)
                      )}
                    </div>
                  );
                }

                // HOME -> MUSIC TAB (only songs, keeps its own music card design)
                if (homeCategoryFilter === 'music') {
                  return (
                    <div className="space-y-6 pt-2 pb-6">
                      <div className="flex items-center justify-between">
                        <h2 className="font-numbers text-[18px] font-black tracking-tight text-white">
                          {activeGenreFilter ? `${activeGenreFilter} Music` : 'Music'}
                        </h2>
                        <span className="text-[11px] font-bold text-[#E2B149]">
                          {pool.length} {pool.length === 1 ? 'song' : 'songs'}
                        </span>
                      </div>

                      {pool.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-[22px] border border-[#1E1E1E] bg-[#0A0A0A] px-6 py-12 text-center">
                          <img
                            src={SIBATUNE_FEATHER_TRANSPARENT}
                            alt="SibaTune"
                            className="h-16 w-16 object-contain opacity-95"
                          />
                          <p className="font-numbers mt-4 text-[18px] font-bold text-white">
                            {activeGenreFilter
                              ? `No ${activeGenreFilter} songs yet`
                              : 'No songs yet'}
                          </p>
                          <p className="mt-1 text-[13px] text-[#8E8E93]">
                            Upload a song and it will appear right here.
                          </p>
                          {activeGenreFilter && (
                            <button
                              type="button"
                              onClick={() => setActiveGenreFilter(null)}
                              className="mt-4 rounded-full bg-[#E2B149] px-5 py-2 text-[13px] font-bold text-[#14110A] active:scale-95"
                            >
                              Show All Music
                            </button>
                          )}
                        </div>
                      ) : (
                        renderRowsList(pool)
                      )}
                    </div>
                  );
                }

                // HOME -> ALL TAB (Hero #1 New Drop, Mixed Latest & Upcoming swipe row, Mixed Audiobooks swipe row, Music list)
                const likedGenres = new Set<string>();
                for (const s of homeCatalogTracks) {
                  if (likedSongsIdSet.has(s.id) && s.genre) {
                    likedGenres.add(s.genre.trim().toLowerCase());
                  }
                }
                const smartMix = buildSmartHomeMix({
                  songs: homeCatalogTracks,
                  userProvince,
                  followedArtistIds: myFollowingIds,
                  likedGenres,
                  songStatsMap,
                  songPlaysMap,
                  waitlistCounts,
                  profilesMap,
                  nowMs,
                  maxItems: 12,
                });

                const filteredMix = smartMix.items.filter((s) =>
                  genreMatchesHomeFilter(s, activeGenreFilter),
                );
                const musicOnlyPool = (
                  activeGenreFilter
                    ? pool.filter(
                        (s) =>
                          s.mediaType !== 'audiobook' &&
                          genreMatchesHomeFilter(s, activeGenreFilter),
                      )
                    : smartMix.items.length > 0
                      ? smartMix.items
                      : pool.filter((s) => s.mediaType !== 'audiobook')
                );

                const heroItems =
                  filteredMix.length > 0
                    ? filteredMix.slice(0, 6)
                    : musicOnlyPool.slice(0, 6);

                const allUpcomingMixed: ComingSoonItem[] = [
                  ...(makhedamaTargetMs > nowMs ? [makhedamaItem] : []),
                  ...scheduledUpcoming,
                ].sort((a, b) => a.releaseAtMs - b.releaseAtMs);

                const trendingTop5 = buildProvinceChart({
                  songs: homeCatalogTracks,
                  province: 'All SA',
                  songStatsMap,
                  songPlaysMap,
                  waitlistCounts,
                  profilesMap,
                  nowMs,
                  limit: 5,
                }).items;

                return (
                  <div className="space-y-7 pb-6 pt-2">
                    {/* Hero #1 New Drop (5s auto-rotate, swipeable) */}
                    {heroItems.length > 0 && (
                      <HeroNewDropCarousel
                        items={heroItems}
                        songPlaysMap={songPlaysMap}
                        profilesMap={profilesMap}
                        currentSongId={currentSongId}
                        isPlaying={isPlaying}
                        onPlaySong={(song) => openSongView(song, null)}
                      />
                    )}

                    {/* Latest & Upcoming */}
                    <MixedLatestUpcomingRow
                      newDrops={musicOnlyPool}
                      comingSoonItems={allUpcomingMixed}
                      songPlaysMap={songPlaysMap}
                      profilesMap={profilesMap}
                      likedIds={likedSongsIdSet}
                      boostsMap={boostsMap}
                      notifyIds={notifyIds}
                      currentSongId={currentSongId}
                      isPlaying={isPlaying}
                      onSeeAll={() => handleSelectBottomTab('search')}
                      onPlaySong={(song) => openSongView(song, null)}
                      onToggleLove={handleToggleLove}
                      onOpenComingSoon={(item) => {
                        if (item.kind === 'audiobook') {
                          openUpcomingAudiobookDirect(item);
                        } else {
                          setOpenedComingSoonItem(item);
                          handleOpenMakhedamaPage();
                        }
                      }}
                      onToggleNotify={(item) => {
                        void handleToggleUpcomingNotify(item.id, item.title);
                      }}
                    />

                    {/* Audiobooks */}
                    <MixedAudiobooksSwipeRow
                      heading="Audiobooks"
                      releasedAudiobooks={allReleasedAudiobooks}
                      upcomingAudiobooks={upcomingAudiobooks}
                      notifiedIds={notifyIds}
                      onSeeAll={() => handleSelectBottomTab('search')}
                      onOpenReleased={openAudiobookItem}
                      onOpenUpcoming={openUpcomingAudiobookDirect}
                      onToggleNotify={(item) => {
                        void handleToggleUpcomingNotify(item.id, item.title);
                      }}
                      canManageBook={canManageAudiobook}
                      onEditAudiobook={(book) => setEditingAudiobook(book)}
                      onToggleArchiveAudiobook={(book) => {
                        void handleToggleArchiveAudiobook(book);
                      }}
                      onRequestDeleteAudiobook={(book) => setDeletingAudiobook(book)}
                    />

                    {/* Trending SA Top 5 — End of Home */}
                    {trendingTop5.length > 0 && (
                      <TrendingSATop5
                        songs={trendingTop5}
                        songPlaysMap={songPlaysMap}
                        profilesMap={profilesMap}
                        currentSongId={currentSongId}
                        isPlaying={isPlaying}
                        onSeeAll={() => handleSelectBottomTab('search')}
                        onPlaySong={(song) => openSongView(song, null)}
                      />
                    )}
                  </div>
                );
              })())}

            {/* SEARCH PAGE — SibaTune Catalog, People, Beats & Playlists */}
            {activeTab === 'search' && (
              <SearchView
                query={searchQuery}
                isOnline={isOnline}
                offlineSongs={offlineSongsList}
                catalogSongs={homeCatalogTracks}
                audiobooks={homeCatalogTracks.filter(
                  (s) =>
                    s.mediaType === 'audiobook' &&
                    (!s.isArchived || canManageAudiobook(s)) &&
                    !(s.releaseAtMs && s.releaseAtMs > nowMs),
                )}
                songStatsMap={songStatsMap}
                profilesMap={profilesMap}
                waitlistCounts={waitlistCounts}
                userProvince={userProvince}
                matchedSongs={searchMatchedSongs}
                matchedBeats={searchMatchedBeats}
                matchedVideos={searchMatchedVideos}
                matchedArtists={searchMatchedArtists}
                matchedPlaylists={searchMatchedPlaylists}
                matchedMakhedama={searchMatchedMakhedama}
                currentSongId={currentSongId}
                isPlaying={isPlaying}
                downloadingIds={downloadingIds}
                likedSongsIdSet={likedSongsIdSet}
                loveCounts={loveCounts}
                songPlaysMap={songPlaysMap}
                verifiedArtistNames={verifiedArtistNames}
                protectedLatestSongId={protectedLatestSongId}
                likeColor={studioStyle.buttons.likeColor}
                likeAnimation={studioStyle.buttons.likeAnimation}
                nowMs={nowMs}
                offlineMeta={offlineMeta}
                myFollowingIds={myFollowingIds}
                myFollowerIds={myFollowerIds}
                popularTags={popularSearchTags}
                followBusy={followBusy}
                currentProfileUid={currentProfile?.uid ?? null}
                onQuickQuery={(word) => setSearchQuery(word)}
                onPlaySong={(song) => openSongView(song, null)}
                onOpenAudiobook={(book) => {
                  if (audioRef.current) {
                    audioRef.current.pause();
                  }
                  setIsPlaying(false);
                  setOpenedAudiobook(book);
                }}
                onToggleLove={handleToggleLove}
                onDownload={handleDownloadSong}
                onOpenLyrics={handleOpenSongLyrics}
                onOpenComments={(target) => setCommentsSong(target)}
                onDeleteSong={handleDeleteSong}
                onOpenVideo={handleOpenVideoDetail}
                onOpenArtist={handleOpenArtistDetail}
                onToggleFollowArtist={(artist) => {
                  const targetPid = mapArtistIdToProfileId(artist.id);
                  const targetProfile: SocialProfile = profilesMap[targetPid] ?? {
                    uid: targetPid,
                    displayName: artist.name,
                    username:
                      artist.username ||
                      artist.name.toLowerCase().replace(/[^a-z0-9]/g, '') ||
                      'user',
                    bio: artist.bio || '',
                    photoUrl: artist.imageUrl || '',
                    isOwner: Boolean(artist.isOwner),
                    isArtist: true,
                    followersCount: artist.followersCount ?? 0,
                    followingCount: artist.followingCount ?? 0,
                    monthlyListeners: artist.monthlyListeners ?? 0,
                    totalPlays: artist.totalPlays ?? 0,
                    songsCount: artist.songsCount ?? 0,
                  };
                  void handleToggleFollowProfile(targetProfile);
                }}
                onOpenBeat={handleOpenBeatDetail}
                onOpenPlaylist={handleOpenAndPlayPlaylist}
                onDeletePlaylist={handleDeletePlaylist}
                onOpenMakhedama={handleOpenMakhedamaPage}
              />
            )}

            {/* YOUR LIBRARY PAGE — Playlists, Songs, Beats, Downloads, Charts, Videos, MAKHEDAMA (NO Search Bar) */}
            {activeTab === 'library' &&
              (!isOnline ? (
                <OfflineOverlay
                  downloads={offlineSongsList}
                  currentSongId={currentSongId}
                  isPlaying={isPlaying}
                  checking={checkingOnline}
                  onRetry={() => {
                    void checkConnectivity().then((ok) => {
                      if (ok) showNotice('Back online!');
                    });
                  }}
                  onPlaySong={(song) => playSong(song, null)}
                  onTogglePlay={handleTogglePlay}
                  onPrevious={handlePrevious}
                  onNext={handleNext}
                />
              ) : (
              <div>
                {openedPlaylist ? (
                  <section aria-label={`Playlist ${openedPlaylist.name}`}>
                    <button
                      type="button"
                      onClick={handleGoBack}
                      className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#F5BE3F]/70 bg-black px-3 py-1.5 text-xs font-bold tracking-wider text-[#F5BE3F] hover:bg-[#F5BE3F]/15"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>BACK TO LIBRARY</span>
                    </button>

                    <div className="mb-4 flex items-center gap-4 border-b border-white/10 pb-4">
                      <CoverArtwork
                        coverDataUrl={openedPlaylist.coverDataUrl}
                        alt={openedPlaylist.name}
                        watermarkSize="sm"
                        className="h-20 w-20 shrink-0 rounded-2xl border border-[#FFD700]/30"
                      />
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
                  <section aria-label="Library" className="space-y-7 pt-1">
                    <div className="flex items-center justify-between gap-3">
                      <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">
                        Library
                      </h1>
                      <button
                        type="button"
                        onClick={() => setCreatePlaylistOpen(true)}
                        className="siba-gold-gradient inline-flex h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-4 text-[13px] font-semibold text-black transition active:scale-95"
                      >
                        <Plus className="h-4 w-4" strokeWidth={2.2} />
                        <span>Playlist</span>
                      </button>
                    </div>

                    {/* Exact 4 Library Tabs: Downloaded / Liked / Playlists / Audiobooks */}
                    <div
                      role="tablist"
                      aria-label="Library sections"
                      className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {(
                        [
                          {id: 'downloads', label: 'Downloaded'},
                          {id: 'liked', label: 'Liked'},
                          {id: 'playlists', label: 'Playlists'},
                          {id: 'audiobooks', label: 'Audiobooks'},
                        ] as const
                      ).map((tab) => {
                        const effectiveSection =
                          librarySection === 'all' || librarySection === 'songs'
                            ? 'downloads'
                            : librarySection;
                        const active = effectiveSection === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() =>
                              replaceCurrentRoute((cur) => ({...cur, librarySection: tab.id}))
                            }
                            className={`inline-flex h-[36px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 text-[13px] leading-none transition active:scale-95 ${
                              active
                                ? 'siba-gold-gradient font-semibold text-black'
                                : 'bg-[#161616] font-medium text-white hover:bg-[#222222]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {(() => {
                      const effectiveSection =
                        librarySection === 'all' || librarySection === 'songs'
                          ? 'downloads'
                          : librarySection;

                      const renderCleanLibraryRows = (
                        items: Song[],
                        emptyTitle: string,
                        emptySubtitle: string,
                        onOpenItem: (song: Song) => void,
                      ) =>
                        items.length === 0 ? (
                          <div className="rounded-[16px] bg-[#161616] px-6 py-10 text-center">
                            <p className="text-[15px] font-semibold text-white">{emptyTitle}</p>
                            <p className="mt-1 text-[13px] text-[#9E9EA6]">{emptySubtitle}</p>
                          </div>
                        ) : (
                          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[16px] bg-[#161616] px-4">
                            {items.map((item) => {
                              const isDownloaded = offlineMeta.has(item.id);
                              return (
                                <div
                                  key={`lib-${item.id}`}
                                  className="flex items-center gap-[14px] py-3"
                                >
                                  <button
                                    type="button"
                                    onClick={() => onOpenItem(item)}
                                    className="flex min-w-0 flex-1 items-center gap-[14px] text-left transition active:opacity-80"
                                  >
                                    <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[12px] bg-[#0A0A0A]">
                                      <CoverArtwork
                                        coverDataUrl={item.coverDataUrl}
                                        alt={item.title}
                                        watermarkSize="xs"
                                        className="h-full w-full"
                                      />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-[15px] font-semibold leading-snug text-white">
                                        {item.title}
                                      </p>
                                      <p className="truncate text-[13px] font-normal text-[#9E9EA6]">
                                        {item.artist}
                                      </p>
                                    </div>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isDownloaded) {
                                        void handleRemoveOfflineDownload(item.id);
                                      } else {
                                        void handleDownloadSong(item);
                                      }
                                    }}
                                    aria-label={
                                      isDownloaded
                                        ? `${item.title} downloaded`
                                        : `Download ${item.title}`
                                    }
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
                                      isDownloaded
                                        ? 'text-[#D4AF37]'
                                        : 'text-[#8E8E93] hover:text-white'
                                    }`}
                                  >
                                    {isDownloaded ? (
                                      <Check className="h-6 w-6" strokeWidth={2} />
                                    ) : (
                                      <Download className="h-6 w-6" strokeWidth={1.75} />
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        );

                      if (effectiveSection === 'downloads') {
                        return renderCleanLibraryRows(
                          offlineSongsList,
                          'No downloaded tracks yet',
                          'Tap the download icon on any track to keep it offline.',
                          (s) => openSongView(s, null),
                        );
                      }

                      if (effectiveSection === 'liked') {
                        const likedItems = homeCatalogTracks.filter((s) =>
                          likedSongsIdSet.has(s.id),
                        );
                        return renderCleanLibraryRows(
                          likedItems,
                          'No liked songs yet',
                          'Tap the heart on any song to save it here.',
                          (s) => openSongView(s, null),
                        );
                      }

                      if (effectiveSection === 'audiobooks') {
                        const audiobookItems = homeCatalogTracks.filter(
                          (s) =>
                            s.mediaType === 'audiobook' &&
                            (!s.isArchived || canManageAudiobook(s)),
                        );
                        return renderCleanLibraryRows(
                          audiobookItems,
                          'No audiobooks yet',
                          'Released audiobooks will appear here.',
                          (book) => {
                            if (audioRef.current) {
                              audioRef.current.pause();
                            }
                            setIsPlaying(false);
                            setOpenedAudiobook(book);
                          },
                        );
                      }

                      if (effectiveSection === 'playlists') {
                        return allPlaylists.length === 0 ? (
                          <div className="rounded-[16px] bg-[#161616] px-6 py-10 text-center">
                            <p className="text-[15px] font-semibold text-white">No playlists yet</p>
                            <p className="mt-1 text-[13px] text-[#9E9EA6]">
                              Create a playlist to group your favourite tracks.
                            </p>
                          </div>
                        ) : (
                          <div className="overflow-hidden rounded-[16px] bg-[#161616] px-3 py-1">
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
                        );
                      }

                      if (effectiveSection === 'charts') {
                        return (
                          <ChartsView
                            songs={songs}
                            songStatsMap={songStatsMap}
                            songPlaysMap={songPlaysMap}
                            loveCounts={loveCounts}
                            likedSongsIdSet={likedSongsIdSet}
                            protectedLatestSongId={protectedLatestSongId}
                            currentSongId={currentSongId}
                            isPlaying={isPlaying}
                            studioStyle={studioStyle}
                            onPlaySong={(song) => openSongView(song, null)}
                            onToggleLove={handleToggleLove}
                          />
                        );
                      }

                      if (effectiveSection === 'videos') {
                        return (
                          <VideosView
                            videos={allVideos}
                            onAddVideoClick={() => {
                              setAddModalMode('video');
                              setAddModalOpen(true);
                            }}
                            onOpenVideo={handleOpenVideoDetail}
                            onDeleteVideo={handleDeleteVideo}
                          />
                        );
                      }

                      if (effectiveSection === 'beats') {
                        return (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <h2 className="text-[20px] font-bold text-white">Beats</h2>
                              <button
                                type="button"
                                onClick={() => {
                                  setAddModalMode('beat');
                                  setAddModalOpen(true);
                                }}
                                className="siba-gold-gradient inline-flex h-[36px] items-center rounded-full px-4 text-[13px] font-semibold text-black"
                              >
                                Add Beat
                              </button>
                            </div>
                            {renderRowsList(beats)}
                          </div>
                        );
                      }

                      if (effectiveSection === 'makhedama') {
                        return (
                          <MakhedamaAlbumSection
                            studioStyle={studioStyle}
                            isNotified={notifyIds.has('makhedama-album')}
                            waitingCountOverride={waitlistCounts['makhedama-album'] ?? 0}
                            onToggleNotify={(id) => {
                              void handleToggleUpcomingNotify(id, 'MAKHEDAMA');
                            }}
                            onBack={() =>
                              replaceCurrentRoute((cur) => ({...cur, librarySection: 'downloads'}))
                            }
                            onShare={(title, artist) => {
                              const shareText = `${title} by ${artist} — Coming Soon on SibaTune`;
                              if (navigator.share) {
                                void navigator.share({title, text: shareText}).catch(() => {});
                              } else if (navigator.clipboard) {
                                void navigator.clipboard.writeText(shareText).catch(() => {});
                                showNotice('Share link copied.');
                              }
                            }}
                            onLockedTrackTap={handleLockedTrackTap}
                            onAlbumReleased={handleMakhedamaReleased}
                          />
                        );
                      }

                      return renderCleanLibraryRows(
                        offlineSongsList,
                        'No downloaded tracks yet',
                        'Tap the download icon on any track to keep it offline.',
                        (s) => openSongView(s, null),
                      );
                    })()}

                    <div aria-hidden="true" className="h-12" />
                  </section>
                )}
              </div>
            ))}

            {/* PREMIUM PAGE — Tilted Crown Hero, Benefits, Monthly/Yearly, Sticky Subscribe CTA */}
            {activeTab === 'premium' && (() => {
              const key = firebaseUser.uid;
              const activePrem = monetizationTick >= 0 ? getActivePremium(key, nowMs) : null;
              return (
                <section aria-label="SibaTune Premium" className="overflow-visible pb-24 pt-2">
                  <PremiumUpgradePanel
                    premium={activePrem}
                    stickyCta
                    onStartCheckout={openPremiumCheckout}
                  />
                </section>
              );
            })()}

            {/* CREATE PAGE — Music and Audiobooks (NO Podcast) */}
            {activeTab === 'create' && (
              <section aria-label="Create and Publish" className="space-y-4 pb-10">
                <div className="rounded-2xl border border-white/10 bg-[#121212] p-4">
                  <h2 className="text-xl font-black text-white">
                    Create on <span className="text-[#FFD700]">SibaTune</span>
                  </h2>
                  <p className="mt-1 text-xs text-white/65">
                    Publish music and audiobooks
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUploadInitialMediaType('music');
                      setUploadOpen(true);
                    }}
                    className="flex items-center gap-3.5 rounded-xl border border-[#FFD700]/45 bg-[#121212] p-4 text-left transition hover:border-[#FFD700]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFD700] text-black">
                      <Music className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-white">Upload Song / Album</p>
                      <p className="text-[11px] text-white/65">
                        Release now or pick a future release date
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUploadInitialMediaType('audiobook');
                      setUploadOpen(true);
                    }}
                    className="flex items-center gap-3.5 rounded-xl border border-white/15 bg-[#121212] p-4 text-left transition hover:border-[#FFD700]/60"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#282828] text-[#FFD700]">
                      <BookOpen className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-white">Publish Audiobook</p>
                      <p className="text-[11px] text-white/65">
                        Shows up under the Home Audiobooks pill
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreatePlaylistOpen(true)}
                    className="flex items-center gap-3.5 rounded-xl border border-white/15 bg-[#121212] p-4 text-left transition hover:border-[#FFD700]/60"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#282828] text-white">
                      <PlusCircle className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-white">Create Playlist</p>
                      <p className="text-[11px] text-white/65">
                        Curate your favorite SibaTune tracks
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAddModalMode('beat');
                      setAddModalOpen(true);
                    }}
                    className="flex items-center gap-3.5 rounded-xl border border-white/15 bg-[#121212] p-4 text-left transition hover:border-[#FFD700]/60"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#282828] text-[#FFD700]">
                      <Disc3 className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-white">Add Beat</p>
                      <p className="text-[11px] text-white/65">Set beat price, mood, BPM &amp; publish</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAddModalMode('video');
                      setAddModalOpen(true);
                    }}
                    className="flex items-center gap-3.5 rounded-xl border border-white/15 bg-[#121212] p-4 text-left transition hover:border-[#FFD700]/60"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#282828] text-[#FFD700]">
                      <Film className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-white">Add Music Video</p>
                      <p className="text-[11px] text-white/65">Publish video link to Library</p>
                    </div>
                  </button>
                </div>
              </section>
            )}

            {/* PROFILE & BOOK ME PAGE (NO Search Bar) */}
            {activeTab === 'profile' && (
              <ProfileView
                isLoggedIn={Boolean(firebaseUser)}
                authReady={authReady}
                currentProfile={currentProfile}
                bannerUrl={profileBannerUrl}
                hdAvatarUrl={profileHdAvatarUrl}
                hdBannerUrl={profileHdBannerUrl}
                profileSongs={
                  currentProfile
                    ? allLibraryTracks.filter(
                        (s) =>
                          s.uploaderUid === currentProfile.uid ||
                          s.artist
                            .toLowerCase()
                            .includes(currentProfile.displayName.toLowerCase()) ||
                          currentProfile.isOwner,
                      )
                    : allLibraryTracks
                }
                songsCount={allLibraryTracks.length}
                beatsCount={beats.length}
                likedCount={lovedSongIds.length}
                offlineCount={offlineMeta.size}
                notificationsEnabled={notificationsEnabled}
                accountTier={(() => {
                  const k = firebaseUser.uid;
                  const prem = monetizationTick >= 0 ? getActivePremium(k, nowMs) : null;
                  return (prem ? 'premium' : 'free') as AccountTier;
                })()}
                premiumRecord={(() => {
                  const k = firebaseUser.uid;
                  return monetizationTick >= 0 ? getActivePremium(k, nowMs) : null;
                })()}
                isArtistMode={(() => {
                  const k = firebaseUser.uid;
                  const map = monetizationTick >= 0 ? loadArtistModeMap() : {};
                  return Boolean(map[k] || currentProfile?.isArtist || currentProfile?.isOwner);
                })()}
                onToggleArtistMode={() => {
                  const k = firebaseUser.uid;
                  const map = loadArtistModeMap();
                  const next = !map[k];
                  saveArtistModeForAccount(k, next);
                  setMonetizationTick((t) => t + 1);
                  showNotice(next ? 'Artist Mode enabled.' : 'Artist Mode disabled.');
                }}
                onOpenPremium={() => setPremiumModalOpen(true)}
                onPlaySong={(song) => openSongView(song, null)}
                onQuickSaveAvatar={async (result) => {
                  if (!currentProfile) return;
                  try {
                    const hdUrl = await saveHdMediaBlob(
                      `avatar:${currentProfile.uid}`,
                      result.hdBlob,
                    );
                    setProfileHdAvatarUrl(hdUrl);
                    await handleSaveProfileUpdates({
                      displayName: currentProfile.displayName,
                      username: currentProfile.username,
                      bio: currentProfile.bio,
                      photoUrl: result.syncDataUrl,
                    });
                  } catch {
                    showNotice('Could not update profile photo.');
                  }
                }}
                onQuickSaveBanner={async (result) => {
                  if (!currentProfile) return;
                  const hdUrl = await saveHdMediaBlob(
                    `banner:${currentProfile.uid}`,
                    result.hdBlob,
                  );
                  setProfileHdBannerUrl(hdUrl);
                  showNotice('Banner updated!');
                }}
                onOpenAuth={() => openAuthModal()}
                onGoogleQuickLogin={handleGoogleQuickLogin}
                onOpenEditProfile={() => setEditProfileOpen(true)}
                onLogout={handleLogout}
                onOpenFollowList={handleOpenFollowList}
                onEnableNotifications={handleEnableNotifications}
                onOpenLikedSongs={() =>
                  navigateForward({
                    ...ROOT_ROUTE,
                    tab: 'library',
                    librarySection: 'playlists',
                    playlistId: LIKED_PLAYLIST_ID,
                  })
                }
                onOpenBeats={() =>
                  navigateForward({
                    ...ROOT_ROUTE,
                    tab: 'library',
                    librarySection: 'beats',
                  })
                }
                onOpenMessages={handleOpenMessagesInbox}
                onOpenMakhedama={handleOpenMakhedamaPage}
                onOpenUpload={() => {
                  setUploadInitialMediaType('music');
                  setUploadOpen(true);
                }}
                onOpenDownloads={() =>
                  navigateForward({
                    ...ROOT_ROUTE,
                    tab: 'library',
                    librarySection: 'downloads',
                  })
                }
                onOpenSettings={() => setSettingsOpen(true)}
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
          studioStyle={studioStyle}
          onTogglePlay={handleTogglePlay}
          onToggleLove={() => {
            if (currentSong) {
              handleToggleLove(currentSong);
            }
          }}
          onOpenPlaylistPicker={(target) => {
            if (protectedLatestSongId && target.id === protectedLatestSongId) {
              showNotice("This is Aybullo's Latest - Cannot add to playlist");
              return;
            }
            setPlaylistPickerSong(target);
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

      {/* Test Ad Banner removed */}

      {!nowPlayingOpen && (
        <BottomNav activeTab={activeTab} onSelectTab={handleSelectBottomTab} />
      )}

      {(() => {
        const activeTarget = currentSong ?? activeLatestSong;
        const activeArtistRaw = (activeTarget?.artist || '').trim();
        const activeArtistLower = activeArtistRaw.toLowerCase();
        const isAybulloTrack =
          Boolean(activeTarget?.pinned) ||
          activeTarget?.uploaderUid === OWNER_PROFILE_ID ||
          isOwnerEmail(activeTarget?.uploaderEmail) ||
          activeArtistLower.includes('aybullo') ||
          activeArtistLower.includes("bab'lusiba") ||
          activeArtistLower.includes('bablusiba') ||
          activeArtistLower === '@aybullo';

        const matchedByName = activeArtistLower
          ? Object.values(profilesMap).find((p) => {
              const dn = p.displayName.trim().toLowerCase();
              const un = p.username.replace(/^@+/, '').trim().toLowerCase();
              const cleanedArtist = activeArtistLower.replace(/^@+/, '');
              return dn === activeArtistLower || un === cleanedArtist;
            })
          : undefined;

        const resolvedUploaderProfile =
          (activeTarget?.uploaderUid ? profilesMap[activeTarget.uploaderUid] : undefined) ??
          matchedByName ??
          (activeArtistLower.includes('nombuso') ? profilesMap['artist-nombuso'] : undefined) ??
          (isAybulloTrack ? (profilesMap[OWNER_PROFILE_ID] ?? null) : null);

        const fallbackSlug =
          activeArtistRaw
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'artist';

        const uploaderProfile: SocialProfile | null =
          resolvedUploaderProfile ??
          (activeTarget && activeArtistRaw
            ? {
                uid: activeTarget.uploaderUid || `artist-${fallbackSlug}`,
                displayName: activeArtistRaw,
                username:
                  activeArtistRaw.replace(/^@+/, '').replace(/\s+/g, '').toLowerCase() ||
                  fallbackSlug,
                bio: `${activeArtistRaw} on SibaTune.`,
                photoUrl: activeTarget.coverDataUrl || '',
                isOwner: false,
                isArtist: true,
                followersCount: 0,
                followingCount: 0,
                monthlyListeners: 0,
                totalPlays: songStatsMap[activeTarget.id]?.plays ?? 0,
                songsCount:
                  allPlayableTracks.filter(
                    (t) => t.artist.trim().toLowerCase() === activeArtistLower,
                  ).length || 1,
              }
            : null);

        const moreTracks =
          activeTarget && activeArtistLower
            ? allPlayableTracks
                .filter(
                  (s) =>
                    s.id !== activeTarget.id &&
                    ((activeTarget.uploaderUid &&
                      s.uploaderUid === activeTarget.uploaderUid) ||
                      s.artist.toLowerCase().includes(activeArtistLower) ||
                      activeArtistLower.includes(s.artist.toLowerCase())),
                )
                .slice(0, 8)
            : [];

        return (
          <NowPlayingView
            isOpen={nowPlayingOpen}
            song={activeTarget}
            fallbackTitle={newDropTitle}
            fallbackArtist={newDropArtist}
            coverDataUrl={currentSong ? currentCover : newDropCover}
            songStats={activeTarget ? songStatsMap[activeTarget.id] : undefined}
            uploaderProfile={uploaderProfile}
            isFollowingUploader={uploaderProfile ? myFollowingIds.has(uploaderProfile.uid) : false}
            uploaderFollowsMe={uploaderProfile ? myFollowerIds.has(uploaderProfile.uid) : false}
            followBusy={followBusy}
            moreFromArtistSongs={moreTracks}
            queueSongs={activeQueue}
            isPlaying={isPlaying}
            isLoadingAudio={isLoadingAudio}
            isDownloading={activeTarget ? downloadingIds.has(activeTarget.id) : false}
            isDownloaded={activeTarget ? offlineMeta.has(activeTarget.id) : false}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            repeatMode={repeatMode}
            isLoved={activeTarget ? likedSongsIdSet.has(activeTarget.id) : false}
            loveCount={
              activeTarget
                ? (loveCounts[activeTarget.id] ??
                  (likedSongsIdSet.has(activeTarget.id) ? 1 : 0))
                : 0
            }
            isModActive={isSibaModModified(sibaModSettings)}
            studioStyle={studioStyle}
            onClose={handleGoBack}
            onTogglePlay={handleTogglePlay}
            onToggleLove={() => {
              if (activeTarget) handleToggleLove(activeTarget);
            }}
            onPrevious={handlePrevious}
            onNext={handleNext}
            onSeek={handleSeek}
            onVolumeChange={handleVolumeChange}
            onToggleShuffle={() =>
              setRepeatMode((prev) => (prev === 'shuffle' ? 'off' : 'shuffle'))
            }
            onCycleRepeatMode={handleToggleRepeat}
            onOpenPlaylistPicker={(target) => {
              if (protectedLatestSongId && target.id === protectedLatestSongId) {
                showNotice("This is Aybullo's Latest - Cannot add to playlist");
                return;
              }
              setPlaylistPickerSong(target);
            }}
            onOpenSibaMod={() => {
              sibaModEngine.resumeIfNeeded();
              setSibaModOpen(true);
            }}
            onDownloadSong={(target) => handleDownloadSong(target)}
            onShareSong={(target) => setShareCardSong(target)}
            onOpenLyrics={() => {
              setLyricsSongId(activeTarget?.id ?? null);
              setLyricsOpen(true);
            }}
            onViewUploaderProfile={() => {
              if (uploaderProfile) {
                handleOpenProfileById(uploaderProfile.uid, uploaderProfile);
              }
            }}
            onToggleFollowUploader={() => {
              if (uploaderProfile) {
                void handleToggleFollowProfile(uploaderProfile);
              }
            }}
            onSearchGenre={(genre) => {
              setSearchQuery(genre);
              navigateForward({...ROOT_ROUTE, tab: 'search'});
            }}
            onOpenAlbum={(albumName) => {
              const matchedPl = allPlaylists.find(
                (p) => p.name.toLowerCase() === albumName.toLowerCase(),
              );
              if (matchedPl) {
                handleOpenAndPlayPlaylist(matchedPl, false);
              } else if (albumName.toLowerCase().includes('makhedama')) {
                handleOpenMakhedamaPage();
              } else {
                navigateForward({...ROOT_ROUTE, tab: 'library', librarySection: 'songs'});
              }
            }}
            onReupSong={handleReupSong}
            onReportSong={handleReportSong}
            onSelectTrackFromList={(target) => playSong(target, playingPlaylistId)}
          />
        );
      })()}

      <SibaModView
        isOpen={sibaModOpen}
        songTitle={currentSong?.title || newDropTitle}
        songSeed={currentSong?.id || newDropTitle}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration || currentSong?.durationSec || 0}
        settings={sibaModSettings}
        onClose={() => setSibaModOpen(false)}
        onChange={handleChangeSibaMod}
        onApplyPreset={handleApplySibaModPreset}
        onReset={handleResetSibaMod}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
      />

      <LyricsDrawer
        song={lyricsSong}
        isOpen={lyricsOpen}
        readOnly={lyricsSong?.id === protectedLatestSongId}
        currentTime={currentTime}
        duration={duration}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
        onClose={() => setLyricsOpen(false)}
        onSaveLyrics={handleSaveLyrics}
      />

      <UploadView
        isOpen={uploadOpen}
        initialMediaType={uploadInitialMediaType}
        existingSongs={songs}
        currentProfile={currentProfile}
        currentUserEmail={firebaseUser?.email}
        isPremium={Boolean(monetizationTick >= 0 && getActivePremium(firebaseUser.uid, nowMs))}
        onOpenPremium={() => setPremiumModalOpen(true)}
        onRequireLogin={(reason) => {
          setUploadOpen(false);
          openAuthModal(reason);
        }}
        onSongPublished={handleSongPublished}
        onOpenBoost={(song) => setBoostSongTarget(song)}
        onClose={() => setUploadOpen(false)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        isOwner={isOwnerLoggedIn}
        isLoggedIn={Boolean(firebaseUser)}
        notificationsEnabled={notificationsEnabled}
        studioStyle={studioStyle}
        onSaveStudioStyle={handleSaveStudioStyle}
        onClose={() => setSettingsOpen(false)}
        onNotice={(msg) => showNotice(msg)}
        onOpenSibaMod={() => {
          sibaModEngine.resumeIfNeeded();
          setSibaModOpen(true);
        }}
        onOpenEditProfile={() => setEditProfileOpen(true)}
        onViewProfile={() => handleSelectBottomTab('profile')}
        onShareProfile={() => {
          const shareUrl = `${window.location.origin}/?artist=${encodeURIComponent(
            currentProfile?.username || 'sibatune',
          )}`;
          const shareText = `Listen to ${
            currentProfile?.displayName || 'SibaTune'
          } on SibaTune`;
          if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            navigator.share({title: 'SibaTune Profile', text: shareText, url: shareUrl}).catch(() => {});
          } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard
              .writeText(shareUrl)
              .then(() => showNotice('Profile link copied!'))
              .catch(() => showNotice(shareUrl));
          } else {
            showNotice(shareUrl);
          }
        }}
        onToggleNotifications={handleEnableNotifications}
        onSelectDefaultGenre={(genre) => {
          setHomeCategoryFilter('all');
          setActiveGenreFilter(genre === 'All' ? null : genre);
          showNotice(`Default genre set to ${genre}.`);
        }}
        isPremium={(() => {
          const k = firebaseUser.uid;
          return Boolean(monetizationTick >= 0 && getActivePremium(k, nowMs));
        })()}
        onResetToFree={() => {
          const k = firebaseUser.uid;
          clearPremiumForAccount(k);
          playCountSinceAdRef.current = 0;
          setMonetizationTick((t) => t + 1);
          showNotice('Account switched to Free plan.');
        }}
        onTestUpdatePopup={() => {
          const simulated: AppConfig = {
            currentVersion: '1.0.0',
            latestVersion: '1.1.0',
            forceUpdate: false,
            whatsNew: ['Faster loading', 'New live cards', 'Bug fixes'],
          };
          setUpdateConfig(simulated);
          setUpdateLaterCount(getUpdateLaterCount(simulated.latestVersion));
          setUpdateSheetOpen(true);
        }}
        onLogout={handleLogout}
      />

      <ShareSheetModal
        song={shareSong}
        onClose={() => setShareSong(null)}
        onNotice={(msg) => showNotice(msg)}
      />

      <NowPlayingShareCardModal
        song={shareCardSong}
        onClose={() => setShareCardSong(null)}
        onNotice={(msg) => showNotice(msg)}
        onMoreOptions={(target) => setShareSong(target)}
      />

      {/* Add Song to Playlist Picker */}
      {playlistPickerSong && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setPlaylistPickerSong(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 text-white sm:rounded-2xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-extrabold text-[#F5BE3F]">
                ADD &ldquo;{playlistPickerSong.title}&rdquo; TO PLAYLIST
              </h3>
              <button type="button" onClick={() => setPlaylistPickerSong(null)}>
                <X className="h-4 w-4 text-white/60" />
              </button>
            </div>
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {playlists.length === 0 ? (
                <p className="py-4 text-center text-xs text-white/60">
                  No custom playlists yet. Create one below!
                </p>
              ) : (
                playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => handleAddSongToExistingPlaylist(pl.id, playlistPickerSong)}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/15 bg-black px-4 py-2 text-left text-xs font-bold text-white hover:border-[#F5BE3F]"
                  >
                    <span className="truncate">{pl.name}</span>
                    <span className="text-[#F5BE3F]">{pl.songIds.length} songs</span>
                  </button>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setPlaylistPickerSong(null);
                setCreatePlaylistOpen(true);
              }}
              className="mt-3 min-h-[44px] w-full rounded-xl bg-[#F5BE3F] text-xs font-extrabold text-black"
            >
              + CREATE NEW PLAYLIST
            </button>
          </div>
        </div>
      )}

      <AddSongModal
        isOpen={addModalOpen}
        mode={addModalMode}
        defaultProducerName={currentProfile?.displayName || 'Producer'}
        onClose={() => setAddModalOpen(false)}
        onPublishBeat={handlePublishBeat}
        onAddVideoItem={handleAddVideoItem}
      />

      <ProducerChatModal
        isOpen={chatModalOpen}
        initialThread={activeBeatChatThread}
        currentUserAuthUid={firebaseUser?.uid ?? null}
        currentProfile={currentProfile}
        isOwner={isOwnerLoggedIn}
        onClose={() => {
          setChatModalOpen(false);
          setActiveBeatChatThread(null);
        }}
        onRequireLogin={(reason) => {
          setChatModalOpen(false);
          openAuthModal(reason);
        }}
        onNotice={(msg) => showNotice(msg)}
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
        bannerUrl={profileBannerUrl}
        hdAvatarUrl={profileHdAvatarUrl}
        hdBannerUrl={profileHdBannerUrl}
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
        myFollowingIds={myFollowingIds}
        myFollowerIds={myFollowerIds}
        onClose={() => setFollowListState((prev) => ({...prev, open: false}))}
        onSelectProfile={(pid) => handleOpenProfileById(pid)}
      />

      <CommentsDrawer
        isOpen={Boolean(commentsSong)}
        song={commentsSong}
        currentUserId={firebaseUser?.uid ?? null}
        currentProfile={currentProfile}
        isOwnerLoggedIn={isOwnerLoggedIn}
        onRequireLogin={(reason) => {
          setCommentsSong(null);
          openAuthModal(reason);
        }}
        onOpenProfile={(pid) => handleOpenProfileById(pid)}
        onClose={() => setCommentsSong(null)}
      />

      {/* Interstitial Test Video Ad (Free accounts only, every 3 plays/skips, 5s countdown) */}
      {/* Interstitial test ad removed */}

      {/* Premium Upgrade Modal -> Opens PayFast Checkout (NO free activation) */}
      <PremiumUpgradeModal
        isOpen={premiumModalOpen}
        premium={(() => {
          const k = firebaseUser.uid;
          return monetizationTick >= 0 ? getActivePremium(k, nowMs) : null;
        })()}
        onClose={() => setPremiumModalOpen(false)}
        onStartCheckout={openPremiumCheckout}
      />

      {/* Artist Boost Song Modal -> Opens PayFast Checkout */}
      <BoostSongModal
        isOpen={Boolean(boostSongTarget)}
        songTitle={boostSongTarget?.title ?? ''}
        onClose={() => setBoostSongTarget(null)}
        onStartCheckout={(plan) => {
          if (!boostSongTarget) return;
          openBoostCheckout(boostSongTarget, plan);
        }}
      />

      {/* PayFast Checkout Bottom Sheet (Premium R29.99/R299.99 & Boost R50.00 / R120.00) */}
      <PayFastCheckoutSheet
        isOpen={Boolean(checkoutTarget)}
        item={checkoutTarget?.item ?? null}
        defaultEmail={firebaseUser?.email ?? ''}
        onCancel={() => setCheckoutTarget(null)}
        onPaymentSuccess={() => {
          if (!checkoutTarget) return '';
          if (checkoutTarget.kind === 'premium') {
            const k = firebaseUser.uid;
            const rec = savePremiumForAccount(k, checkoutTarget.plan);
            playCountSinceAdRef.current = 0;
            setMonetizationTick((t) => t + 1);
            return formatDateReadable(rec.untilMs);
          }
          const rec = saveBoostSong(checkoutTarget.song.id, checkoutTarget.plan);
          setBoostsMap(loadBoostsMap());
          return formatDateReadable(rec.boostedUntilMs);
        }}
      />

      {/* App Update Bottom Sheet (v1.0.0 ready for Firebase remote config) */}
      <UpdateAvailableSheet
        isOpen={updateSheetOpen}
        config={updateConfig}
        forced={
          updateConfig.forceUpdate &&
          updateLaterCount >= MAX_UPDATE_LATER_TAPS
        }
        laterCount={updateLaterCount}
        maxLater={MAX_UPDATE_LATER_TAPS}
        onUpdateNow={() => {
          resetUpdateLaterCount();
          setUpdateSheetOpen(false);
          if (updateConfig.storeUrl) {
            window.location.href = updateConfig.storeUrl;
            return;
          }
          showNotice(`Updating to v${updateConfig.latestVersion}...`);
          window.setTimeout(() => window.location.reload(), 450);
        }}
        onLater={() => {
          const nextCount = incrementUpdateLaterCount(updateConfig.latestVersion);
          setUpdateLaterCount(nextCount);
          setUpdateSheetOpen(false);
        }}
      />
      {/* Automatic Notifications Popup after install/login */}
      {notifPromptOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sibatune-notif-title"
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
        >
          <div className="w-full max-w-sm rounded-[22px] border border-[#7E602A]/85 bg-[radial-gradient(ellipse_at_50%_0%,rgba(146,110,40,0.32),rgba(20,17,12,0.98)_65%)] p-5 text-center shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E2B149]/60 bg-[#241C0C] text-[#E2B149]">
              <Bell className="h-6 w-6" strokeWidth={2.1} />
            </div>
            <h3 id="sibatune-notif-title" className="mt-3 text-[18px] font-bold text-white">
              Turn on release alerts
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#A8A39A]">
              Get notified instantly when <span className="font-semibold text-[#E2B149]">MAKHEDAMA</span>, new audiobooks, and fresh drops go live on SibaTune.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setNotifPromptOpen(false);
                  try {
                    localStorage.setItem('sibatune_notif_prompt_dismissed_v1', '1');
                  } catch {
                    // ignore storage errors
                  }
                }}
                className="h-11 flex-1 rounded-full border border-white/15 bg-[#1B1B19] text-[13px] font-semibold text-[#CFCFCF] transition hover:bg-[#252522] active:scale-[0.98]"
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleEnableNotifications();
                }}
                className="h-11 flex-1 rounded-full bg-[#E2B149] text-[13px] font-bold text-[#14110A] transition hover:bg-[#EBBC58] active:scale-[0.98]"
              >
                Enable Alerts
              </button>
            </div>
          </div>
        </div>
      )}

      <EditAudiobookModal
        book={editingAudiobook}
        saving={audiobookEditSaving}
        onClose={() => setEditingAudiobook(null)}
        onSave={handleSaveEditedAudiobook}
        onDeleteBook={(book) => {
          setEditingAudiobook(null);
          setDeletingAudiobook(book);
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deletingAudiobook)}
        busy={audiobookDeleteBusy}
        message={
          deletingAudiobook
            ? `Delete ${deletingAudiobook.title} permanently? This cannot be undone.`
            : ''
        }
        onCancel={() => setDeletingAudiobook(null)}
        onConfirm={() => {
          void handleConfirmDeleteAudiobook();
        }}
      />
      <ProvincePickerModal
        isOpen={provincePickerOpen}
        selectedProvince={userProvince}
        onSelect={(prov) => {
          setUserProvince(prov);
          saveUserProvince(prov);
          showNotice(`Location set to ${prov}.`);
        }}
        onClose={() => setProvincePickerOpen(false)}
      />
    </div>
  );
}
