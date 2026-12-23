import {ChevronRight, Sparkles, Zap} from 'lucide-react';
import {useEffect, useState} from 'react';
import afrobeatsImg from '../assets/images/genre_afrobeats_drums_1797063169740.jpg';
import afrohouseImg from '../assets/images/genre_afrohouse_dj_1797063169604.jpg';
import amapianoImg from '../assets/images/genre_amapiano_keys_1797063168713.jpg';
import hiphopImg from '../assets/images/genre_hiphop_mic_1797063170822.jpg';
import rnbImg from '../assets/images/genre_rnb_singer_1797063170391.jpg';
import {
  DEFAULT_STUDIO_STYLE,
  GENRE_COLOR_HEX,
  getBannerBadgeClasses,
  getCaptionAnimationClass,
  getGenreFontClass,
  type StudioStyleConfig,
} from '../types/studioStyle';

export type CaptionAction =
  | {type: 'genre'; genre: string}
  | {type: 'new-release'}
  | {type: 'upcoming'};

interface CaptionSlide {
  id: string;
  label: string;
  subtitle: string;
  badge?: string;
  badgeStyle?: 'gold' | 'blue' | 'red';
  accentColor: string;
  fontClass: string;
  animClass: string;
  glowRgba: string;
  imageUrl: string;
  electric?: boolean;
  action: CaptionAction;
}

interface HomeLiveCaptionProps {
  latestCover?: string;
  latestTitle?: string;
  studioStyle?: StudioStyleConfig;
  onSelectCaption: (action: CaptionAction) => void;
}

export function HomeLiveCaption({
  latestCover,
  latestTitle = 'AYBULLO Latest Drop',
  studioStyle = DEFAULT_STUDIO_STYLE,
  onSelectCaption,
}: HomeLiveCaptionProps) {
  const [index, setIndex] = useState(0);

  const g = studioStyle.genreCaptions;
  const b = studioStyle.banners;

  const slides: CaptionSlide[] = [
    {
      id: 'amapiano',
      label: g.amapiano.text || 'AMAPIANO',
      subtitle: 'Log drums & piano keys · Tap to explore',
      accentColor: GENRE_COLOR_HEX[g.amapiano.color],
      fontClass: getGenreFontClass(g.amapiano.font),
      animClass: getCaptionAnimationClass(g.amapiano.animation),
      glowRgba: `${GENRE_COLOR_HEX[g.amapiano.color]}55`,
      imageUrl: g.amapiano.imageUrl || amapianoImg,
      action: {type: 'genre', genre: 'Amapiano'},
    },
    {
      id: 'hiphop',
      label: g.hiphop.text || 'HIP HOP',
      subtitle: 'Raw bars & 808 studio sessions · Tap to filter',
      accentColor: GENRE_COLOR_HEX[g.hiphop.color],
      fontClass: getGenreFontClass(g.hiphop.font),
      animClass: getCaptionAnimationClass(g.hiphop.animation),
      glowRgba: `${GENRE_COLOR_HEX[g.hiphop.color]}55`,
      imageUrl: g.hiphop.imageUrl || hiphopImg,
      action: {type: 'genre', genre: 'Hip Hop'},
    },
    {
      id: 'afrohouse',
      label: g.afrohouse.text || 'AFRO HOUSE (3 STEP)',
      subtitle: 'Electric club grooves & DJ sets · Tap to filter',
      accentColor: GENRE_COLOR_HEX[g.afrohouse.color],
      fontClass: getGenreFontClass(g.afrohouse.font),
      animClass: getCaptionAnimationClass(g.afrohouse.animation),
      glowRgba: `${GENRE_COLOR_HEX[g.afrohouse.color]}55`,
      imageUrl: g.afrohouse.imageUrl || afrohouseImg,
      electric: true,
      action: {type: 'genre', genre: 'Afro House'},
    },
    {
      id: 'afrobeats',
      label: g.afrobeats.text || 'AFROBEATS',
      subtitle: 'Percussion rhythms & global vibes · Tap to filter',
      accentColor: GENRE_COLOR_HEX[g.afrobeats.color],
      fontClass: getGenreFontClass(g.afrobeats.font),
      animClass: getCaptionAnimationClass(g.afrobeats.animation),
      glowRgba: `${GENRE_COLOR_HEX[g.afrobeats.color]}55`,
      imageUrl: g.afrobeats.imageUrl || afrobeatsImg,
      action: {type: 'genre', genre: 'Afrobeats'},
    },
    {
      id: 'rnb',
      label: g.rnb.text || 'RNB',
      subtitle: 'Late night soul & melodies · Tap to filter',
      accentColor: GENRE_COLOR_HEX[g.rnb.color],
      fontClass: getGenreFontClass(g.rnb.font),
      animClass: getCaptionAnimationClass(g.rnb.animation),
      glowRgba: `${GENRE_COLOR_HEX[g.rnb.color]}55`,
      imageUrl: g.rnb.imageUrl || rnbImg,
      action: {type: 'genre', genre: 'RnB'},
    },
    {
      id: 'new-release',
      label: g['new-release'].text || 'NEW RELEASE',
      subtitle: latestTitle,
      badge: b.newDrop.text || 'NEW DROP',
      badgeStyle: b.newDrop.badgeStyle,
      accentColor: GENRE_COLOR_HEX[g['new-release'].color],
      fontClass: getGenreFontClass(g['new-release'].font),
      animClass: getCaptionAnimationClass(g['new-release'].animation),
      glowRgba: `${GENRE_COLOR_HEX[g['new-release'].color]}66`,
      imageUrl:
        g['new-release'].imageUrl ||
        latestCover ||
        '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg',
      electric: true,
      action: {type: 'new-release'},
    },
    {
      id: 'upcoming',
      label: g.upcoming.text || 'UPCOMING',
      subtitle: 'MAKHEDAMA Album · 18 Tracks',
      badge: b.comingSoon.text || 'COMING SOON',
      badgeStyle: b.comingSoon.badgeStyle,
      accentColor: GENRE_COLOR_HEX[g.upcoming.color],
      fontClass: getGenreFontClass(g.upcoming.font),
      animClass: getCaptionAnimationClass(g.upcoming.animation),
      glowRgba: `${GENRE_COLOR_HEX[g.upcoming.color]}60`,
      imageUrl: g.upcoming.imageUrl || '/assets/aistudio/InShot_20260925_111601149_0d0180d6.jpg',
      electric: true,
      action: {type: 'upcoming'},
    },
  ];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const current = slides[index % slides.length];

  return (
    <div className="mb-5">
      <button
        type="button"
        onClick={() => onSelectCaption(current.action)}
        style={{
          borderColor: `${current.accentColor}66`,
          boxShadow: `0 0 24px ${current.glowRgba}`,
        }}
        className="group relative flex w-full items-center gap-3.5 overflow-hidden rounded-2xl border bg-[#070B14] p-2.5 text-left transition-all duration-300 active:scale-[0.99]"
      >
        <div
          className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border bg-black"
          style={{borderColor: `${current.accentColor}55`}}
        >
          <img
            src={current.imageUrl}
            alt={current.label}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 text-sm font-black tracking-[0.14em] ${current.fontClass} ${current.animClass}`}
              style={{
                color: current.accentColor,
                textShadow: current.electric ? `0 0 12px ${current.accentColor}` : undefined,
              }}
            >
              {current.electric ? (
                <Zap className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{current.label}</span>
            </span>

            {current.badge && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[9px] font-black tracking-wider ${getBannerBadgeClasses(
                  current.badgeStyle ?? 'blue',
                )}`}
              >
                {current.badge}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs font-medium text-white/75">{current.subtitle}</p>
        </div>

        <ChevronRight className="h-4 w-4 shrink-0 text-white/60 transition-transform group-hover:translate-x-0.5" />
      </button>

      <div className="mt-2 flex items-center justify-center gap-1.5">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            aria-label={`Show ${s.label}`}
            onClick={() => setIndex(idx)}
            style={{
              backgroundColor: idx === index ? s.accentColor : 'rgba(255,255,255,0.2)',
            }}
            className={`h-1.5 rounded-full transition-all ${idx === index ? 'w-5' : 'w-1.5'}`}
          />
        ))}
      </div>
    </div>
  );
}
