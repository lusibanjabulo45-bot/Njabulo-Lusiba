export type PlayButtonStyle =
  | 'gold-circle'
  | 'electric-blue-circle'
  | 'white-circle'
  | 'black-gold-border'
  | 'glowing-neon'
  | 'square';

export type ButtonSizeOption = 'small' | 'medium' | 'big';
export type NextPrevStyleOption = 'circle' | 'square' | 'arrow-only';
export type StudioAccentColor = 'gold' | 'blue' | 'white';
export type StudioExtendedColor = 'gold' | 'blue' | 'red' | 'white';
export type LikeColorOption = 'red' | 'gold' | 'white';
export type LikeAnimationOption = 'pop' | 'glow' | 'bounce';
export type ActionButtonStyleOption = 'default' | 'outline' | 'pill';
export type CaptionAnimationOption = 'glow' | 'blink' | 'slide' | 'wave' | 'none';
export type CaptionPositionOption = 'top' | 'center';
export type GenreColorOption = 'gold' | 'blue' | 'red' | 'white' | 'green' | 'pink' | 'orange';
export type GenreFontOption = 'display' | 'sans' | 'mono' | 'italic';
export type BannerBadgeStyleOption = 'gold' | 'blue' | 'red';
export type TitleWeightOption = 'bold' | 'normal';
export type ArtistStyleOption = 'small-grey' | 'gold' | 'white';

export type GenreCaptionKey =
  | 'amapiano'
  | 'hiphop'
  | 'afrohouse'
  | 'afrobeats'
  | 'rnb'
  | 'new-release'
  | 'upcoming';

export interface GenreCaptionStyleItem {
  text: string;
  color: GenreColorOption;
  font: GenreFontOption;
  animation: CaptionAnimationOption;
  imageUrl: string;
}

export interface BannerCaptionConfig {
  text: string;
  color: StudioExtendedColor;
  badgeStyle: BannerBadgeStyleOption;
}

export interface ButtonPlayingStyleConfig {
  playStyle: PlayButtonStyle;
  playSize: ButtonSizeOption;
  nextPrevStyle: NextPrevStyleOption;
  nextPrevColor: StudioAccentColor;
  shuffleRepeatColor: StudioAccentColor;
  showShuffleRepeat: boolean;
  likeColor: LikeColorOption;
  likeAnimation: LikeAnimationOption;
  actionStyle: ActionButtonStyleOption;
  actionColor: StudioAccentColor;
  showDownload: boolean;
  showShare: boolean;
  showPlaylist: boolean;
}

export interface HomeCaptionStyleConfig {
  text: string;
  color: StudioExtendedColor;
  fontSize: ButtonSizeOption;
  animation: CaptionAnimationOption;
  position: CaptionPositionOption;
}

export interface NowPlayingCaptionConfig {
  titleWeight: TitleWeightOption;
  titleSize: ButtonSizeOption;
  titleColor: StudioExtendedColor;
  artistStyle: ArtistStyleOption;
}

export type StudioThemePresetId = 'aybullo-gold' | 'midnight-blue' | 'red-fire' | 'custom';

export interface StudioThemeConfig {
  preset: StudioThemePresetId;
  bgColor: string;
  mainColor: string;
  buttonColor: string;
  textColor: string;
  glowColor: string;
}

export const THEME_PRESETS: Record<
  Exclude<StudioThemePresetId, 'custom'>,
  {label: string; config: StudioThemeConfig}
> = {
  'aybullo-gold': {
    label: 'AYBULLO GOLD',
    config: {
      preset: 'aybullo-gold',
      bgColor: '#000000',
      mainColor: '#FFD700',
      buttonColor: '#FFD700',
      textColor: '#FFFFFF',
      glowColor: '#FFD700',
    },
  },
  'midnight-blue': {
    label: 'BLACK GOLD',
    config: {
      preset: 'midnight-blue',
      bgColor: '#000000',
      mainColor: '#FFD700',
      buttonColor: '#FFD700',
      textColor: '#FFFFFF',
      glowColor: '#FFD700',
    },
  },
  'red-fire': {
    label: 'RED FIRE',
    config: {
      preset: 'red-fire',
      bgColor: '#000000',
      mainColor: '#FF2D2D',
      buttonColor: '#FF2D2D',
      textColor: '#FFFFFF',
      glowColor: '#FF5722',
    },
  },
};

export const DEFAULT_STUDIO_THEME: StudioThemeConfig = THEME_PRESETS['aybullo-gold'].config;

export function applyThemeCssVars(theme: StudioThemeConfig | undefined): void {
  if (typeof document === 'undefined') return;
  const t = theme ?? DEFAULT_STUDIO_THEME;
  const root = document.documentElement;
  root.style.setProperty('--ay-bg', t.bgColor || '#000000');
  root.style.setProperty('--ay-main', t.mainColor || '#FFD700');
  root.style.setProperty('--ay-btn', t.buttonColor || '#FFD700');
  root.style.setProperty('--ay-text', t.textColor || '#FFFFFF');
  root.style.setProperty('--ay-glow', t.glowColor || '#FFD700');
}

export interface StudioStyleConfig {
  buttons: ButtonPlayingStyleConfig;
  homeCaption: HomeCaptionStyleConfig;
  genreCaptions: Record<GenreCaptionKey, GenreCaptionStyleItem>;
  nowPlayingCaption: NowPlayingCaptionConfig;
  banners: {
    comingSoon: BannerCaptionConfig;
    newDrop: BannerCaptionConfig;
    trending: BannerCaptionConfig;
  };
  theme: StudioThemeConfig;
  updatedAtMs?: number;
}

export const STUDIO_STYLE_STORAGE_KEY = 'aybullo_studio_style_v1';

export const DEFAULT_STUDIO_STYLE: StudioStyleConfig = {
  buttons: {
    playStyle: 'gold-circle',
    playSize: 'medium',
    nextPrevStyle: 'circle',
    nextPrevColor: 'white',
    shuffleRepeatColor: 'gold',
    showShuffleRepeat: true,
    likeColor: 'gold',
    likeAnimation: 'pop',
    actionStyle: 'default',
    actionColor: 'white',
    showDownload: true,
    showShare: true,
    showPlaylist: true,
  },
  homeCaption: {
    text: 'SIBATUNE',
    color: 'gold',
    fontSize: 'small',
    animation: 'none',
    position: 'center',
  },
  genreCaptions: {
    amapiano: {
      text: 'AMAPIANO',
      color: 'gold',
      font: 'display',
      animation: 'glow',
      imageUrl: '',
    },
    hiphop: {
      text: 'HIP HOP',
      color: 'orange',
      font: 'display',
      animation: 'none',
      imageUrl: '',
    },
    afrohouse: {
      text: 'AFRO HOUSE (3 STEP)',
      color: 'blue',
      font: 'display',
      animation: 'glow',
      imageUrl: '',
    },
    afrobeats: {
      text: 'AFROBEATS',
      color: 'green',
      font: 'sans',
      animation: 'none',
      imageUrl: '',
    },
    rnb: {
      text: 'RNB',
      color: 'pink',
      font: 'italic',
      animation: 'none',
      imageUrl: '',
    },
    'new-release': {
      text: 'NEW RELEASE',
      color: 'blue',
      font: 'display',
      animation: 'glow',
      imageUrl: '',
    },
    upcoming: {
      text: 'UPCOMING',
      color: 'blue',
      font: 'display',
      animation: 'wave',
      imageUrl: '',
    },
  },
  nowPlayingCaption: {
    titleWeight: 'bold',
    titleSize: 'big',
    titleColor: 'white',
    artistStyle: 'small-grey',
  },
  banners: {
    comingSoon: {
      text: 'COMING SOON',
      color: 'gold',
      badgeStyle: 'gold',
    },
    newDrop: {
      text: 'NEW DROP',
      color: 'gold',
      badgeStyle: 'gold',
    },
    trending: {
      text: 'TRENDING THIS WEEK',
      color: 'gold',
      badgeStyle: 'gold',
    },
  },
  theme: DEFAULT_STUDIO_THEME,
};

export const GENRE_COLOR_HEX: Record<GenreColorOption, string> = {
  gold: '#F5BE3F',
  blue: '#F5BE3F',
  red: '#FF3B5C',
  white: '#FFFFFF',
  green: '#22C55E',
  pink: '#EC4899',
  orange: '#FF9E2C',
};

export const EXTENDED_COLOR_HEX: Record<StudioExtendedColor, string> = {
  gold: '#F5BE3F',
  blue: '#F5BE3F',
  red: '#FF3B5C',
  white: '#FFFFFF',
};

export const ACCENT_COLOR_HEX: Record<StudioAccentColor, string> = {
  gold: '#F5BE3F',
  blue: '#F5BE3F',
  white: '#FFFFFF',
};

export function getCaptionAnimationClass(anim: CaptionAnimationOption): string {
  switch (anim) {
    case 'glow':
      return 'animate-caption-glow';
    case 'blink':
      return 'animate-caption-blink';
    case 'slide':
      return 'animate-caption-slide';
    case 'wave':
      return 'animate-caption-wave';
    default:
      return '';
  }
}

export function getGenreFontClass(font: GenreFontOption): string {
  switch (font) {
    case 'mono':
      return 'font-mono-tabular';
    case 'italic':
      return 'italic font-sans';
    case 'sans':
      return 'font-sans';
    default:
      return 'font-display';
  }
}

export function getBannerBadgeClasses(style: BannerBadgeStyleOption): string {
  switch (style) {
    case 'gold':
      return 'border border-[#F5BE3F]/70 bg-[#F5BE3F] text-black shadow-[0_0_12px_rgba(245,190,63,0.45)]';
    case 'red':
      return 'border border-[#FF3B5C]/70 bg-[#FF2E54] text-white shadow-[0_0_12px_rgba(255,46,84,0.45)]';
    default:
      return 'border border-[#F5BE3F]/70 bg-[#F5BE3F] text-black shadow-[0_0_12px_rgba(245,190,63,0.45)]';
  }
}

export function mergeStudioStyleWithDefaults(
  partial: Partial<StudioStyleConfig> | null | undefined,
): StudioStyleConfig {
  if (!partial || typeof partial !== 'object') {
    return DEFAULT_STUDIO_STYLE;
  }

  const d = DEFAULT_STUDIO_STYLE;
  const gIn = partial.genreCaptions ?? ({} as Partial<Record<GenreCaptionKey, GenreCaptionStyleItem>>);

  const mergeGenre = (key: GenreCaptionKey): GenreCaptionStyleItem => ({
    ...d.genreCaptions[key],
    ...(gIn[key] ?? {}),
  });

  const mergedHomeCaption = {
    ...d.homeCaption,
    ...(partial.homeCaption ?? {}),
  };
  if (/no\s*dna\s*just\s*rsa/i.test(mergedHomeCaption.text || '')) {
    mergedHomeCaption.text = d.homeCaption.text;
  }

  return {
    buttons: {
      ...d.buttons,
      ...(partial.buttons ?? {}),
    },
    homeCaption: mergedHomeCaption,
    genreCaptions: {
      amapiano: mergeGenre('amapiano'),
      hiphop: mergeGenre('hiphop'),
      afrohouse: mergeGenre('afrohouse'),
      afrobeats: mergeGenre('afrobeats'),
      rnb: mergeGenre('rnb'),
      'new-release': mergeGenre('new-release'),
      upcoming: mergeGenre('upcoming'),
    },
    nowPlayingCaption: {
      ...d.nowPlayingCaption,
      ...(partial.nowPlayingCaption ?? {}),
    },
    banners: {
      comingSoon: {
        ...d.banners.comingSoon,
        ...(partial.banners?.comingSoon ?? {}),
      },
      newDrop: {
        ...d.banners.newDrop,
        ...(partial.banners?.newDrop ?? {}),
      },
      trending: {
        ...d.banners.trending,
        ...(partial.banners?.trending ?? {}),
      },
    },
    theme: {
      ...DEFAULT_STUDIO_THEME,
      ...(partial.theme ?? {}),
    },
    updatedAtMs: typeof partial.updatedAtMs === 'number' ? partial.updatedAtMs : undefined,
  };
}

export function loadLocalStudioStyle(): StudioStyleConfig {
  try {
    const raw = localStorage.getItem(STUDIO_STYLE_STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_STYLE;
    const parsed = JSON.parse(raw) as Partial<StudioStyleConfig>;
    return mergeStudioStyleWithDefaults(parsed);
  } catch {
    return DEFAULT_STUDIO_STYLE;
  }
}

export function saveLocalStudioStyle(config: StudioStyleConfig): void {
  try {
    localStorage.setItem(STUDIO_STYLE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}
