import {
  Check,
  Download,
  Heart,
  ImagePlus,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Type,
  Wand2,
} from 'lucide-react';
import {useState, type ChangeEvent} from 'react';
import {
  ACCENT_COLOR_HEX,
  DEFAULT_STUDIO_STYLE,
  EXTENDED_COLOR_HEX,
  GENRE_COLOR_HEX,
  THEME_PRESETS,
  getBannerBadgeClasses,
  getCaptionAnimationClass,
  getGenreFontClass,
  type ActionButtonStyleOption,
  type ArtistStyleOption,
  type BannerBadgeStyleOption,
  type ButtonSizeOption,
  type CaptionAnimationOption,
  type CaptionPositionOption,
  type GenreCaptionKey,
  type GenreColorOption,
  type GenreFontOption,
  type LikeAnimationOption,
  type LikeColorOption,
  type NextPrevStyleOption,
  type PlayButtonStyle,
  type StudioAccentColor,
  type StudioExtendedColor,
  type StudioStyleConfig,
  type StudioThemePresetId,
  type TitleWeightOption,
} from '../types/studioStyle';

interface AybulloStudioPanelProps {
  studioStyle: StudioStyleConfig;
  onSave: (next: StudioStyleConfig, actionLabel: 'SAVE' | 'SAVE + PUBLISH') => Promise<void>;
}

const GENRE_TABS: Array<{key: GenreCaptionKey; shortLabel: string}> = [
  {key: 'amapiano', shortLabel: 'AMAPIANO'},
  {key: 'hiphop', shortLabel: 'HIP HOP'},
  {key: 'afrohouse', shortLabel: 'AFRO HOUSE'},
  {key: 'afrobeats', shortLabel: 'AFROBEATS'},
  {key: 'rnb', shortLabel: 'RNB'},
  {key: 'new-release', shortLabel: 'NEW RELEASE'},
  {key: 'upcoming', shortLabel: 'UPCOMING'},
];

async function compressGenrePicToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const targetW = 240;
        const targetH = Math.max(120, Math.round((img.height / Math.max(1, img.width)) * targetW));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        let q = 0.78;
        let out = canvas.toDataURL('image/jpeg', q);
        while (out.length > 62000 && q > 0.35) {
          q -= 0.1;
          out = canvas.toDataURL('image/jpeg', q);
        }
        resolve(out);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function AybulloStudioPanel({studioStyle, onSave}: AybulloStudioPanelProps) {
  const [draft, setDraft] = useState<StudioStyleConfig>(studioStyle);
  const [studioTab, setStudioTab] = useState<'buttons' | 'captions' | 'theme'>('buttons');
  const [activeGenreKey, setActiveGenreKey] = useState<GenreCaptionKey>('amapiano');
  const [saving, setSaving] = useState(false);
  const [savedTag, setSavedTag] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);

  const handleAction = async (label: 'SAVE' | 'SAVE + PUBLISH') => {
    setSaving(true);
    setSavedTag(null);
    try {
      await onSave({...draft, updatedAtMs: Date.now()}, label);
      setSavedTag(label === 'SAVE' ? 'SAVED TO ALL FANS ✓' : 'PUBLISHED LIVE ✓');
      window.setTimeout(() => setSavedTag(null), 3500);
    } finally {
      setSaving(false);
    }
  };

  const handleGenreImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compactUrl = await compressGenrePicToDataUrl(file);
      setDraft((prev) => ({
        ...prev,
        genreCaptions: {
          ...prev.genreCaptions,
          [activeGenreKey]: {
            ...prev.genreCaptions[activeGenreKey],
            imageUrl: compactUrl,
          },
        },
      }));
    } catch {
      // ignore invalid image
    }
  };

  const playPreviewClass = (() => {
    const sizeCls =
      draft.buttons.playSize === 'small'
        ? 'h-11 w-11'
        : draft.buttons.playSize === 'big'
          ? 'h-16 w-16'
          : 'h-14 w-14';
    switch (draft.buttons.playStyle) {
      case 'electric-blue-circle':
        return `${sizeCls} rounded-full bg-[#FFD700] text-black shadow-[0_0_20px_rgba(255,215,0,0.65)]`;
      case 'white-circle':
        return `${sizeCls} rounded-full bg-white text-black shadow-[0_0_14px_rgba(255,255,255,0.4)]`;
      case 'black-gold-border':
        return `${sizeCls} rounded-full border-2 border-[#F5BE3F] bg-black text-[#F5BE3F] gold-glow`;
      case 'glowing-neon':
        return `${sizeCls} rounded-full border border-[#FFD700] bg-[#141006] text-[#FFD700] animate-play-neon`;
      case 'square':
        return `${sizeCls} rounded-2xl bg-[#F5C143] text-black gold-btn-glow`;
      default:
        return `${sizeCls} rounded-full bg-[#F5C143] text-black gold-btn-glow`;
    }
  })();

  const activeGenre = draft.genreCaptions[activeGenreKey];

  return (
    <section
      aria-label="SibaTune STUDIO"
      className="rounded-2xl border-2 border-[#F5BE3F]/75 bg-gradient-to-b from-[#171207] via-[#0B0B0D] to-[#050B16] p-4 shadow-[0_0_28px_rgba(245,190,63,0.18)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F5BE3F]/25 pb-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-black tracking-[0.16em] text-[#F5BE3F]">
            <Wand2 className="h-4 w-4" />
            <span>SibaTune STUDIO</span>
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#FFD700]">
            OWNER CONTROL · Live Style Sync for All Fans
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDraft(DEFAULT_STUDIO_STYLE);
          }}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-black/70 px-2.5 text-[11px] font-bold text-white/75 hover:border-[#F5BE3F] hover:text-[#F5BE3F]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Mode Switch Tabs */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setStudioTab('buttons')}
          className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-extrabold tracking-wide transition ${
            studioTab === 'buttons'
              ? 'bg-[#F5BE3F] text-black shadow-[0_0_14px_rgba(245,190,63,0.45)]'
              : 'border border-white/15 bg-black/60 text-white/75 hover:text-white'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Buttons</span>
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('captions')}
          className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-extrabold tracking-wide transition ${
            studioTab === 'captions'
              ? 'bg-[#FFD700] text-black shadow-[0_0_14px_rgba(255,215,0,0.45)]'
              : 'border border-white/15 bg-black/60 text-white/75 hover:text-white'
          }`}
        >
          <Type className="h-3.5 w-3.5" />
          <span>Captions</span>
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('theme')}
          className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-extrabold tracking-wide transition ${
            studioTab === 'theme'
              ? 'bg-white text-black shadow-[0_0_14px_rgba(255,255,255,0.4)]'
              : 'border border-white/15 bg-black/60 text-white/75 hover:text-white'
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          <span>Theme</span>
        </button>
      </div>

      {studioTab === 'buttons' ? (
        <div className="mt-4 space-y-4">
          {/* Live Interactive Preview Strip */}
          <div className="rounded-xl border border-white/15 bg-black/80 p-3">
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-white/50">
              Live Player Buttons Preview
            </p>
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                aria-label="Preview previous"
                style={{color: ACCENT_COLOR_HEX[draft.buttons.nextPrevColor]}}
                className={`flex h-9 w-9 items-center justify-center ${
                  draft.buttons.nextPrevStyle === 'circle'
                    ? 'rounded-full border border-current/40 bg-white/5'
                    : draft.buttons.nextPrevStyle === 'square'
                      ? 'rounded-lg border border-current/40 bg-white/5'
                      : ''
                }`}
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={() => setPreviewPlaying((p) => !p)}
                aria-label="Preview play button"
                className={`flex items-center justify-center transition active:scale-95 ${playPreviewClass}`}
              >
                {previewPlaying ? (
                  <Pause className="h-6 w-6 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6 fill-current" />
                )}
              </button>

              <button
                type="button"
                aria-label="Preview next"
                style={{color: ACCENT_COLOR_HEX[draft.buttons.nextPrevColor]}}
                className={`flex h-9 w-9 items-center justify-center ${
                  draft.buttons.nextPrevStyle === 'circle'
                    ? 'rounded-full border border-current/40 bg-white/5'
                    : draft.buttons.nextPrevStyle === 'square'
                      ? 'rounded-lg border border-current/40 bg-white/5'
                      : ''
                }`}
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>

              {draft.buttons.showShuffleRepeat && (
                <span
                  style={{color: ACCENT_COLOR_HEX[draft.buttons.shuffleRepeatColor]}}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5"
                >
                  <Shuffle className="h-4 w-4" />
                </span>
              )}

              <span
                className={`flex h-8 w-8 items-center justify-center ${
                  draft.buttons.likeAnimation === 'glow'
                    ? 'animate-love-glow'
                    : draft.buttons.likeAnimation === 'bounce'
                      ? 'animate-love-bounce'
                      : 'animate-red-heartbeat'
                }`}
                style={{
                  color:
                    draft.buttons.likeColor === 'gold'
                      ? '#F5BE3F'
                      : draft.buttons.likeColor === 'white'
                        ? '#FFFFFF'
                        : '#FF2E54',
                }}
              >
                <Heart className="h-5 w-5 fill-current" />
              </span>
            </div>

            <div className="mt-3 flex items-center justify-center gap-3 text-[10px]">
              {draft.buttons.showPlaylist && (
                <span
                  style={{color: ACCENT_COLOR_HEX[draft.buttons.actionColor]}}
                  className={`inline-flex items-center gap-1 px-2 py-1 font-bold ${
                    draft.buttons.actionStyle === 'outline'
                      ? 'rounded-lg border border-current/60'
                      : draft.buttons.actionStyle === 'pill'
                        ? 'rounded-full bg-white/10'
                        : ''
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" /> Playlist
                </span>
              )}
              {draft.buttons.showDownload && (
                <span
                  style={{color: ACCENT_COLOR_HEX[draft.buttons.actionColor]}}
                  className={`inline-flex items-center gap-1 px-2 py-1 font-bold ${
                    draft.buttons.actionStyle === 'outline'
                      ? 'rounded-lg border border-current/60'
                      : draft.buttons.actionStyle === 'pill'
                        ? 'rounded-full bg-white/10'
                        : ''
                  }`}
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </span>
              )}
              {draft.buttons.showShare && (
                <span
                  style={{color: ACCENT_COLOR_HEX[draft.buttons.actionColor]}}
                  className={`inline-flex items-center gap-1 px-2 py-1 font-bold ${
                    draft.buttons.actionStyle === 'outline'
                      ? 'rounded-lg border border-current/60'
                      : draft.buttons.actionStyle === 'pill'
                        ? 'rounded-full bg-white/10'
                        : ''
                  }`}
                >
                  <Share2 className="h-3.5 w-3.5" /> Share
                </span>
              )}
            </div>
          </div>

          {/* Play Button Style */}
          <div>
            <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
              Play Button Style
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {[
                {id: 'gold-circle' as PlayButtonStyle, label: 'Gold Circle'},
                {id: 'electric-blue-circle' as PlayButtonStyle, label: 'Electric Blue Circle'},
                {id: 'white-circle' as PlayButtonStyle, label: 'White Circle'},
                {id: 'black-gold-border' as PlayButtonStyle, label: 'Black + Gold Border'},
                {id: 'glowing-neon' as PlayButtonStyle, label: 'Glowing Neon'},
                {id: 'square' as PlayButtonStyle, label: 'Square'},
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({...p, buttons: {...p.buttons, playStyle: opt.id}}))
                  }
                  className={`min-h-[38px] rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                    draft.buttons.playStyle === opt.id
                      ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                      : 'border-white/15 bg-black/60 text-white/75'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Play Button Size */}
          <div>
            <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
              Play Button Size
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['small', 'medium', 'big'] as ButtonSizeOption[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({...p, buttons: {...p.buttons, playSize: sz}}))
                  }
                  className={`min-h-[38px] rounded-xl border text-xs font-bold capitalize ${
                    draft.buttons.playSize === sz
                      ? 'border-[#F5BE3F] bg-[#F5BE3F] text-black'
                      : 'border-white/15 bg-black/60 text-white/75'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Next/Prev Buttons */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
                Next / Prev Style
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  {id: 'circle' as NextPrevStyleOption, label: 'Circle'},
                  {id: 'square' as NextPrevStyleOption, label: 'Square'},
                  {id: 'arrow-only' as NextPrevStyleOption, label: 'Arrow Only'},
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({...p, buttons: {...p.buttons, nextPrevStyle: opt.id}}))
                    }
                    className={`min-h-[38px] rounded-xl border px-1.5 text-[11px] font-bold ${
                      draft.buttons.nextPrevStyle === opt.id
                        ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                        : 'border-white/15 bg-black/60 text-white/75'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
                Next / Prev Color
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(['gold', 'blue', 'white'] as StudioAccentColor[]).map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({...p, buttons: {...p.buttons, nextPrevColor: col}}))
                    }
                    className={`min-h-[38px] rounded-xl border text-xs font-bold capitalize ${
                      draft.buttons.nextPrevColor === col
                        ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                        : 'border-white/15 bg-black/60 text-white/75'
                    }`}
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Shuffle / Repeat Buttons */}
          <div className="rounded-xl border border-white/10 bg-black/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
                Shuffle / Repeat Buttons
              </p>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    buttons: {...p.buttons, showShuffleRepeat: !p.buttons.showShuffleRepeat},
                  }))
                }
                className={`min-h-[32px] rounded-lg px-3 text-[11px] font-extrabold ${
                  draft.buttons.showShuffleRepeat
                    ? 'bg-[#22C55E] text-black'
                    : 'border border-white/20 bg-black text-white/70'
                }`}
              >
                {draft.buttons.showShuffleRepeat ? 'SHOW' : 'HIDE'}
              </button>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(['gold', 'blue', 'white'] as StudioAccentColor[]).map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({...p, buttons: {...p.buttons, shuffleRepeatColor: col}}))
                  }
                  className={`min-h-[36px] rounded-lg border text-xs font-bold capitalize ${
                    draft.buttons.shuffleRepeatColor === col
                      ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                      : 'border-white/15 bg-black/60 text-white/75'
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>
          </div>

          {/* Like Button */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
                Like Button Heart Color
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(['red', 'gold', 'white'] as LikeColorOption[]).map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({...p, buttons: {...p.buttons, likeColor: col}}))
                    }
                    className={`min-h-[38px] rounded-xl border text-xs font-bold capitalize ${
                      draft.buttons.likeColor === col
                        ? 'border-[#FF3B5C] bg-[#FF3B5C]/20 text-white'
                        : 'border-white/15 bg-black/60 text-white/75'
                    }`}
                  >
                    {col}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
                Like Animation
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(['pop', 'glow', 'bounce'] as LikeAnimationOption[]).map((anim) => (
                  <button
                    key={anim}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({...p, buttons: {...p.buttons, likeAnimation: anim}}))
                    }
                    className={`min-h-[38px] rounded-xl border text-xs font-bold capitalize ${
                      draft.buttons.likeAnimation === anim
                        ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                        : 'border-white/15 bg-black/60 text-white/75'
                    }`}
                  >
                    {anim}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Download / Share / Playlist Buttons */}
          <div className="rounded-xl border border-white/10 bg-black/50 p-3 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
              Download / Share / Playlist Buttons
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Style</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['default', 'outline', 'pill'] as ActionButtonStyleOption[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({...p, buttons: {...p.buttons, actionStyle: st}}))
                      }
                      className={`min-h-[34px] rounded-lg border text-[10px] font-bold capitalize ${
                        draft.buttons.actionStyle === st
                          ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                          : 'border-white/15 bg-black text-white/70'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Color</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['gold', 'blue', 'white'] as StudioAccentColor[]).map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({...p, buttons: {...p.buttons, actionColor: col}}))
                      }
                      className={`min-h-[34px] rounded-lg border text-[10px] font-bold capitalize ${
                        draft.buttons.actionColor === col
                          ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                          : 'border-white/15 bg-black text-white/70'
                      }`}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                {key: 'showDownload' as const, label: 'Download'},
                {key: 'showShare' as const, label: 'Share'},
                {key: 'showPlaylist' as const, label: 'Playlist'},
              ].map((item) => {
                const visible = draft.buttons[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        buttons: {...p.buttons, [item.key]: !p.buttons[item.key]},
                      }))
                    }
                    className={`min-h-[36px] rounded-lg border text-[11px] font-bold ${
                      visible
                        ? 'border-[#22C55E]/70 bg-[#22C55E]/15 text-[#22C55E]'
                        : 'border-white/15 bg-black text-white/50'
                    }`}
                  >
                    {item.label}: {visible ? 'ON' : 'OFF'}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleAction('SAVE')}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5BE3F] text-sm font-black tracking-wider text-black shadow-[0_0_20px_rgba(245,190,63,0.45)] transition hover:bg-[#FFD05B] disabled:opacity-50"
          >
            {savedTag && <Check className="h-4 w-4" />}
            <span>{saving ? 'SAVING...' : savedTag || 'SAVE'}</span>
          </button>
        </div>
      ) : studioTab === 'captions' ? (
        <div className="mt-4 space-y-5">
          {/* 1. Home Caption */}
          <div className="rounded-xl border border-white/15 bg-black/60 p-3 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD700]">
              Home Caption
            </p>
            <input
              type="text"
              maxLength={80}
              value={draft.homeCaption.text}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  homeCaption: {...p.homeCaption, text: e.target.value},
                }))
              }
              placeholder="SibaTune"
              className="min-h-[40px] w-full rounded-xl border border-white/15 bg-[#0D0D0D] px-3 text-xs font-bold text-white focus:border-[#FFD700] focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Color</span>
                <div className="grid grid-cols-4 gap-1">
                  {(['gold', 'blue', 'red', 'white'] as StudioExtendedColor[]).map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({...p, homeCaption: {...p.homeCaption, color: col}}))
                      }
                      className={`min-h-[34px] rounded-lg border text-[10px] font-bold capitalize ${
                        draft.homeCaption.color === col
                          ? 'border-[#FFD700] bg-[#FFD700]/20 text-white'
                          : 'border-white/15 bg-black text-white/65'
                      }`}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Font Size</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['small', 'medium', 'big'] as ButtonSizeOption[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({...p, homeCaption: {...p.homeCaption, fontSize: sz}}))
                      }
                      className={`min-h-[34px] rounded-lg border text-[10px] font-bold capitalize ${
                        draft.homeCaption.fontSize === sz
                          ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                          : 'border-white/15 bg-black text-white/65'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Animation</span>
                <div className="grid grid-cols-5 gap-1">
                  {(['glow', 'blink', 'slide', 'wave', 'none'] as CaptionAnimationOption[]).map(
                    (anim) => (
                      <button
                        key={anim}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            homeCaption: {...p.homeCaption, animation: anim},
                          }))
                        }
                        className={`min-h-[32px] rounded-lg border text-[10px] font-bold capitalize ${
                          draft.homeCaption.animation === anim
                            ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                            : 'border-white/15 bg-black text-white/65'
                        }`}
                      >
                        {anim}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Position</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['top', 'center'] as CaptionPositionOption[]).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({...p, homeCaption: {...p.homeCaption, position: pos}}))
                      }
                      className={`min-h-[32px] rounded-lg border text-[11px] font-bold capitalize ${
                        draft.homeCaption.position === pos
                          ? 'border-[#F5BE3F] bg-[#F5BE3F] text-black'
                          : 'border-white/15 bg-black text-white/70'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Home Caption Preview */}
            <div className="rounded-lg border border-white/10 bg-black p-2.5 text-center">
              <span
                style={{color: EXTENDED_COLOR_HEX[draft.homeCaption.color]}}
                className={`inline-block font-black tracking-[0.26em] ${
                  draft.homeCaption.fontSize === 'big'
                    ? 'text-base'
                    : draft.homeCaption.fontSize === 'medium'
                      ? 'text-sm'
                      : 'text-[11px]'
                } ${getCaptionAnimationClass(draft.homeCaption.animation)}`}
              >
                {draft.homeCaption.text || 'SibaTune'}
              </span>
            </div>
          </div>

          {/* 2. Live Genre Captions */}
          <div className="rounded-xl border border-white/15 bg-black/60 p-3 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
              Live Genre Captions &amp; Pictures
            </p>
            <div className="flex flex-wrap gap-1.5">
              {GENRE_TABS.map((gt) => (
                <button
                  key={gt.key}
                  type="button"
                  onClick={() => setActiveGenreKey(gt.key)}
                  className={`min-h-[34px] rounded-lg border px-2.5 text-[10px] font-extrabold ${
                    activeGenreKey === gt.key
                      ? 'border-[#F5BE3F] bg-[#F5BE3F] text-black'
                      : 'border-white/15 bg-black text-white/75'
                  }`}
                >
                  {gt.shortLabel}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 border-t border-white/10 pt-2.5">
              <input
                type="text"
                maxLength={50}
                value={activeGenre.text}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    genreCaptions: {
                      ...p.genreCaptions,
                      [activeGenreKey]: {
                        ...p.genreCaptions[activeGenreKey],
                        text: e.target.value,
                      },
                    },
                  }))
                }
                placeholder="Caption Text"
                className="min-h-[38px] w-full rounded-xl border border-white/15 bg-[#0D0D0D] px-3 text-xs font-bold text-white focus:border-[#F5BE3F] focus:outline-none"
              />

              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Color</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['gold', 'blue', 'red', 'white', 'green', 'pink', 'orange'] as GenreColorOption[]).map(
                    (col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            genreCaptions: {
                              ...p.genreCaptions,
                              [activeGenreKey]: {
                                ...p.genreCaptions[activeGenreKey],
                                color: col,
                              },
                            },
                          }))
                        }
                        className={`min-h-[32px] rounded-lg border px-2.5 text-[10px] font-bold capitalize ${
                          activeGenre.color === col
                            ? 'border-white bg-white/15 text-white'
                            : 'border-white/15 bg-black text-white/65'
                        }`}
                      >
                        <span
                          className="mr-1 inline-block h-2 w-2 rounded-full"
                          style={{backgroundColor: GENRE_COLOR_HEX[col]}}
                        />
                        {col}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <span className="mb-1 block text-[10px] font-bold text-white/60">Font</span>
                  <div className="grid grid-cols-4 gap-1">
                    {(['display', 'sans', 'mono', 'italic'] as GenreFontOption[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            genreCaptions: {
                              ...p.genreCaptions,
                              [activeGenreKey]: {
                                ...p.genreCaptions[activeGenreKey],
                                font: f,
                              },
                            },
                          }))
                        }
                        className={`min-h-[32px] rounded-lg border text-[10px] font-bold capitalize ${
                          activeGenre.font === f
                            ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                            : 'border-white/15 bg-black text-white/65'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[10px] font-bold text-white/60">Animation</span>
                  <div className="grid grid-cols-5 gap-1">
                    {(['glow', 'blink', 'slide', 'wave', 'none'] as CaptionAnimationOption[]).map(
                      (anim) => (
                        <button
                          key={anim}
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              genreCaptions: {
                                ...p.genreCaptions,
                                [activeGenreKey]: {
                                  ...p.genreCaptions[activeGenreKey],
                                  animation: anim,
                                },
                              },
                            }))
                          }
                          className={`min-h-[32px] rounded-lg border text-[10px] font-bold capitalize ${
                            activeGenre.animation === anim
                              ? 'border-[#FFD700] bg-[#FFD700]/20 text-[#FFD700]'
                              : 'border-white/15 bg-black text-white/65'
                          }`}
                        >
                          {anim}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </div>

              {/* Matching Pic Picker */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black p-2.5">
                <div className="flex items-center gap-2.5">
                  {activeGenre.imageUrl ? (
                    <img
                      src={activeGenre.imageUrl}
                      alt={activeGenre.text}
                      className="h-10 w-14 rounded-lg border border-white/20 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-14 items-center justify-center rounded-lg border border-white/15 bg-[#121212] text-[9px] font-bold text-white/50">
                      DEFAULT
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] font-bold text-white">Matching Pic</p>
                    <p
                      style={{color: GENRE_COLOR_HEX[activeGenre.color]}}
                      className={`text-xs font-extrabold ${getGenreFontClass(activeGenre.font)} ${getCaptionAnimationClass(activeGenre.animation)}`}
                    >
                      {activeGenre.text}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#FFD700]/60 bg-[#141006] px-2.5 text-[11px] font-bold text-[#FFD700] hover:bg-[#FFD700]/15">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>Change Pic</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleGenreImagePick}
                      className="hidden"
                    />
                  </label>
                  {activeGenre.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          genreCaptions: {
                            ...p.genreCaptions,
                            [activeGenreKey]: {
                              ...p.genreCaptions[activeGenreKey],
                              imageUrl: '',
                            },
                          },
                        }))
                      }
                      aria-label="Reset genre pic"
                      className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-white/15 bg-black text-white/70 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Now Playing Caption */}
          <div className="rounded-xl border border-white/15 bg-black/60 p-3 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
              Now Playing Caption
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Title Weight</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['bold', 'normal'] as TitleWeightOption[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          nowPlayingCaption: {...p.nowPlayingCaption, titleWeight: w},
                        }))
                      }
                      className={`min-h-[34px] rounded-lg border text-xs font-bold capitalize ${
                        draft.nowPlayingCaption.titleWeight === w
                          ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                          : 'border-white/15 bg-black text-white/70'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Title Size</span>
                <div className="grid grid-cols-3 gap-1">
                  {(['small', 'medium', 'big'] as ButtonSizeOption[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          nowPlayingCaption: {...p.nowPlayingCaption, titleSize: sz},
                        }))
                      }
                      className={`min-h-[34px] rounded-lg border text-[11px] font-bold capitalize ${
                        draft.nowPlayingCaption.titleSize === sz
                          ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                          : 'border-white/15 bg-black text-white/70'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">Title Color</span>
                <div className="grid grid-cols-4 gap-1">
                  {(['white', 'gold', 'blue', 'red'] as StudioExtendedColor[]).map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          nowPlayingCaption: {...p.nowPlayingCaption, titleColor: col},
                        }))
                      }
                      className={`min-h-[34px] rounded-lg border text-[10px] font-bold capitalize ${
                        draft.nowPlayingCaption.titleColor === col
                          ? 'border-[#FFD700] bg-[#FFD700]/20 text-white'
                          : 'border-white/15 bg-black text-white/70'
                      }`}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="mb-1 block text-[10px] font-bold text-white/60">
                  Artist Name Style
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    {id: 'small-grey' as ArtistStyleOption, label: 'Small Grey'},
                    {id: 'gold' as ArtistStyleOption, label: 'Gold'},
                    {id: 'white' as ArtistStyleOption, label: 'White'},
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          nowPlayingCaption: {...p.nowPlayingCaption, artistStyle: st.id},
                        }))
                      }
                      className={`min-h-[34px] rounded-lg border text-[10px] font-bold ${
                        draft.nowPlayingCaption.artistStyle === st.id
                          ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                          : 'border-white/15 bg-black text-white/70'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Banner Captions */}
          <div className="rounded-xl border border-white/15 bg-black/60 p-3 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
              Banner Captions (COMING SOON / NEW DROP / TRENDING)
            </p>
            {(
              [
                {key: 'comingSoon' as const, label: 'COMING SOON'},
                {key: 'newDrop' as const, label: 'NEW DROP'},
                {key: 'trending' as const, label: 'TRENDING'},
              ] as const
            ).map((item) => {
              const cfg = draft.banners[item.key];
              return (
                <div
                  key={item.key}
                  className="rounded-xl border border-white/10 bg-[#0B0B0D] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold text-white/60">{item.label}</span>
                    <span
                      style={{
                        color:
                          cfg.badgeStyle === 'red'
                            ? '#FFFFFF'
                            : cfg.color === 'white'
                              ? undefined
                              : EXTENDED_COLOR_HEX[cfg.color],
                      }}
                      className={`rounded-md px-2 py-0.5 text-[9px] font-black tracking-wider ${getBannerBadgeClasses(
                        cfg.badgeStyle,
                      )}`}
                    >
                      {cfg.text || item.label}
                    </span>
                  </div>

                  <input
                    type="text"
                    maxLength={40}
                    value={cfg.text}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        banners: {
                          ...p.banners,
                          [item.key]: {...p.banners[item.key], text: e.target.value},
                        },
                      }))
                    }
                    className="min-h-[36px] w-full rounded-lg border border-white/15 bg-black px-2.5 text-xs font-bold text-white focus:border-[#F5BE3F] focus:outline-none"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="mb-1 block text-[9px] font-bold text-white/50">Color</span>
                      <div className="grid grid-cols-4 gap-1">
                        {(['white', 'gold', 'blue', 'red'] as StudioExtendedColor[]).map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                banners: {
                                  ...p.banners,
                                  [item.key]: {...p.banners[item.key], color: col},
                                },
                              }))
                            }
                            className={`min-h-[28px] rounded border text-[9px] font-bold capitalize ${
                              cfg.color === col
                                ? 'border-[#FFD700] bg-[#FFD700]/20 text-white'
                                : 'border-white/15 bg-black text-white/60'
                            }`}
                          >
                            {col}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="mb-1 block text-[9px] font-bold text-white/50">
                        Badge Style
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            {id: 'gold' as BannerBadgeStyleOption, label: 'Gold'},
                            {id: 'blue' as BannerBadgeStyleOption, label: 'Blue'},
                            {id: 'red' as BannerBadgeStyleOption, label: 'Red'},
                          ] as const
                        ).map((bs) => (
                          <button
                            key={bs.id}
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                banners: {
                                  ...p.banners,
                                  [item.key]: {...p.banners[item.key], badgeStyle: bs.id},
                                },
                              }))
                            }
                            className={`min-h-[28px] rounded border text-[9px] font-bold ${
                              cfg.badgeStyle === bs.id
                                ? 'border-[#F5BE3F] bg-[#F5BE3F]/20 text-[#F5BE3F]'
                                : 'border-white/15 bg-black text-white/60'
                            }`}
                          >
                            {bs.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleAction('SAVE + PUBLISH')}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#F5BE3F] text-sm font-black tracking-wider text-black shadow-[0_0_22px_rgba(255,215,0,0.45)] transition hover:brightness-110 disabled:opacity-50"
          >
            {savedTag && <Check className="h-4 w-4" />}
            <span>{saving ? 'PUBLISHING...' : savedTag || 'SAVE + PUBLISH'}</span>
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* 1-Tap Presets */}
          <div className="rounded-xl border border-white/15 bg-black/60 p-3 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F5BE3F]">
              1-Tap App Theme Presets
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(Object.keys(THEME_PRESETS) as Array<Exclude<StudioThemePresetId, 'custom'>>).map(
                (presetKey) => {
                  const preset = THEME_PRESETS[presetKey];
                  const active = draft.theme.preset === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => setDraft((p) => ({...p, theme: preset.config}))}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-[#FFD700] bg-white/10'
                          : 'border-white/15 bg-black/70 hover:border-white/35'
                      }`}
                    >
                      <span className="text-[11px] font-black text-white">{preset.label}</span>
                      <span className="flex shrink-0 items-center gap-1">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/30"
                          style={{backgroundColor: preset.config.bgColor}}
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/30"
                          style={{backgroundColor: preset.config.mainColor}}
                        />
                      </span>
                    </button>
                  );
                },
              )}
            </div>
          </div>

          {/* Custom Color Pickers */}
          <div className="rounded-xl border border-white/15 bg-black/60 p-3 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD700]">
              Custom Theme Colors (Owner Control)
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  {key: 'bgColor' as const, label: 'Background'},
                  {key: 'mainColor' as const, label: 'Main Gold/Blue'},
                  {key: 'buttonColor' as const, label: 'Buttons'},
                  {key: 'textColor' as const, label: 'Text'},
                ] as const
              ).map((field) => (
                <label
                  key={field.key}
                  className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-[#0B0B0D] p-2.5"
                >
                  <span className="text-[10px] font-bold text-white/70">{field.label}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draft.theme[field.key]}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          theme: {
                            ...p.theme,
                            preset: 'custom',
                            [field.key]: e.target.value,
                          },
                        }))
                      }
                      className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono-tabular text-[10px] font-bold text-white/80 uppercase">
                      {draft.theme[field.key]}
                    </span>
                  </div>
                </label>
              ))}
            </div>

            {/* Live Theme Mini Preview */}
            <div
              style={{
                backgroundColor: draft.theme.bgColor,
                color: draft.theme.textColor,
                borderColor: `${draft.theme.glowColor}55`,
              }}
              className="rounded-xl border p-3.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-black">Good Morning, AYBULLO</p>
                  <p style={{color: draft.theme.mainColor}} className="text-[10px] font-extrabold">
                    SibaTune
                  </p>
                </div>
                <span
                  style={{backgroundColor: draft.theme.buttonColor, color: '#000000'}}
                  className="rounded-full px-3 py-1 text-[10px] font-black"
                >
                  LIVE PREVIEW
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleAction('SAVE + PUBLISH')}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD700] to-[#FFD700] text-sm font-black tracking-wider text-black shadow-[0_0_22px_rgba(255,215,0,0.45)] transition hover:brightness-110 disabled:opacity-50"
          >
            {savedTag && <Check className="h-4 w-4" />}
            <span>{saving ? 'PUBLISHING THEME...' : savedTag || 'SAVE + PUBLISH'}</span>
          </button>
        </div>
      )}
    </section>
  );
}
