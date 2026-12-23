import {ArrowLeft, Pause, Play, Sparkles} from 'lucide-react';
import {useMemo, useRef, type PointerEvent as ReactPointerEvent} from 'react';
import {
  DEFAULT_SIBAMOD_SETTINGS,
  SIBAMOD_PRESETS,
  type SibaModPreset,
  type SibaModSettings,
} from '../utils/sibaModEngine';
import {FlatFeatherMark} from './PremiumALogo';

interface SibaModViewProps {
  isOpen: boolean;
  songTitle: string;
  songSeed: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  settings: SibaModSettings;
  onClose: () => void;
  onChange: (next: SibaModSettings) => void;
  onApplyPreset: (preset: SibaModPreset) => void;
  onReset: () => void;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
}

function generateWaveformBars(seedStr: string, count = 42): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    bars.push((Math.abs(hash) % 68) + 26);
  }
  return bars;
}

function GoldToggle({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full border transition-all duration-200 ${
        checked
          ? 'border-[#FFD700] bg-gradient-to-r from-[#D49818] via-[#FFD700] to-[#FFE885] shadow-[0_0_14px_rgba(255,215,0,0.45)]'
          : 'border-white/15 bg-[#1C1C1E]'
      }`}
    >
      <span
        className={`h-[20px] w-[20px] rounded-full shadow-md transition-transform duration-200 ${
          checked ? 'translate-x-[22px] bg-black' : 'translate-x-[2px] bg-white/85'
        }`}
      />
    </button>
  );
}

interface RotaryKnobProps {
  label: string;
  value: number; // 0 - 100
  disabled?: boolean;
  onChange: (next: number) => void;
}

function RotaryKnob({label, value, disabled = false, onChange}: RotaryKnobProps) {
  const dragRef = useRef<{startY: number; startVal: number; pointerId: number} | null>(null);
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 270 / 360;
  const arcLength = circumference * arcFraction;
  const fillLength = (clamped / 100) * arcLength;
  const indicatorAngleDeg = -135 + (clamped / 100) * 270;

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {startY: e.clientY, startVal: clamped, pointerId: e.pointerId};
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || disabled) return;
    const deltaY = drag.startY - e.clientY;
    const next = Math.max(0, Math.min(100, Math.round(drag.startVal + deltaY * 0.65)));
    if (next !== clamped) onChange(next);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label} knob`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => !disabled && onChange(0)}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(Math.min(100, clamped + 5));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(Math.max(0, clamped - 5));
          }
        }}
        className={`relative flex h-[108px] w-[108px] touch-none select-none items-center justify-center rounded-full border border-white/10 bg-[#0A0A0A] shadow-[inset_0_2px_12px_rgba(0,0,0,0.9),0_0_22px_rgba(255,215,0,0.12)] transition ${
          disabled ? 'cursor-not-allowed opacity-45' : 'cursor-ns-resize active:scale-[0.98]'
        }`}
      >
        {/* Outer SVG progress arc */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-[225deg]">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#242426"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#FFD700"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${fillLength} ${circumference}`}
            style={{
              filter: clamped > 0 ? 'drop-shadow(0 0 6px rgba(255,215,0,0.85))' : undefined,
            }}
          />
        </svg>

        {/* Inner brushed dial */}
        <div
          style={{transform: `rotate(${indicatorAngleDeg}deg)`}}
          className="relative flex h-[70px] w-[70px] items-start justify-center rounded-full border border-[#FFD700]/25 bg-gradient-to-b from-[#1D1D1F] to-[#090909] shadow-lg"
        >
          <span className="mt-2 h-3.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,215,0,0.9)]" />
        </div>

        {/* Center numeric badge */}
        <span className="pointer-events-none absolute font-mono-tabular text-[15px] font-black text-white">
          {clamped}
        </span>
      </div>
      <div className="text-center">
        <p className="text-[12px] font-bold tracking-wide text-white">{label}</p>
        <p className="text-[10px] font-medium text-[#8E8E93]">Drag up / down</p>
      </div>
    </div>
  );
}

function GoldSlider({
  value,
  min,
  max,
  step = 1,
  disabled = false,
  ariaLabel,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  ariaLabel: string;
  onChange: (next: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <input
      type="range"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{
        background: `linear-gradient(to right, #FFD700 ${pct}%, #262628 ${pct}%)`,
      }}
      className={`sibamod-range h-1.5 w-full rounded-full transition-opacity ${
        disabled ? 'opacity-35 cursor-not-allowed' : ''
      }`}
    />
  );
}

export function SibaModView({
  isOpen,
  songTitle,
  songSeed,
  isPlaying,
  currentTime,
  duration,
  settings,
  onClose,
  onChange,
  onApplyPreset,
  onReset,
  onTogglePlay,
  onSeek,
}: SibaModViewProps) {
  const waveformRef = useRef<HTMLDivElement | null>(null);

  const waveformBars = useMemo(() => generateWaveformBars(songSeed || 'sibamod', 42), [songSeed]);

  if (!isOpen) return null;

  const progressRatio =
    duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  const update = (patch: Partial<SibaModSettings>) => {
    onChange({
      ...settings,
      ...patch,
      activePresetId: null,
    });
  };

  const handleSeekClientX = (clientX: number) => {
    const el = waveformRef.current;
    if (!el || duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(Number((pct * duration).toFixed(2)));
  };

  const isDefault =
    !settings.activePresetId &&
    settings.playSpeed === DEFAULT_SIBAMOD_SETTINGS.playSpeed &&
    settings.pitch === DEFAULT_SIBAMOD_SETTINGS.pitch &&
    !settings.distortEnabled &&
    !settings.reverbEnabled &&
    !settings.delayEnabled &&
    settings.delayTime === 0 &&
    settings.delayIntensity === 0 &&
    settings.lowPass === 0 &&
    settings.highPass === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SIBAMOD"
      className="animate-nowplaying-slide-up fixed inset-0 z-50 flex flex-col bg-black text-white"
    >
      {/* Subtle top gold ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden bg-black"
      >
        <div className="absolute left-1/2 -top-24 h-64 w-[520px] -translate-x-1/2 rounded-full bg-[#FFD700]/16 blur-[100px]" />
      </div>

      {/* Top Header: [Back arrow] [SIBAMOD white bold + small gold feather logo] [Reset GOLD] */}
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-black/75 px-4 backdrop-blur-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to Now Playing"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white transition hover:border-[#FFD700]/50 hover:text-[#FFD700] active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <h1 className="text-[18px] font-black tracking-[0.14em] text-white">SIBAMOD</h1>
          <FlatFeatherMark className="h-6 w-6 shrink-0" />
        </div>

        <button
          type="button"
          onClick={onReset}
          className={`px-2 py-1.5 text-[13px] font-extrabold tracking-wide transition active:scale-95 ${
            isDefault
              ? 'text-[#FFD700]/55 hover:text-[#FFD700]'
              : 'text-[#FFD700] drop-shadow-[0_0_10px_rgba(255,215,0,0.65)]'
          }`}
        >
          Reset
        </button>
      </header>

      {/* Scrollable Body */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-28 pt-4">
        <div className="mx-auto max-w-xl space-y-4">
          {/* Presets Header: 'Select a preset' + 'Stay on' + GOLD toggle */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#FFD700]" />
                <h2 className="text-[14px] font-extrabold text-white">Select a preset</h2>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-[12px] font-bold text-[#A1A1AA]">Stay on</span>
                <GoldToggle
                  checked={settings.stayOn}
                  label="Stay on for next songs"
                  onToggle={() => onChange({...settings, stayOn: !settings.stayOn})}
                />
              </div>
            </div>

            {/* 2-row horizontal scroll preset cards */}
            <div className="no-scrollbar -mx-4 grid grid-flow-col grid-rows-2 gap-2.5 overflow-x-auto px-4 pb-1">
              {SIBAMOD_PRESETS.map((preset) => {
                const selected = settings.activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className={`group rounded-[16px] p-[1px] text-left transition active:scale-[0.97] ${
                      selected
                        ? 'bg-gradient-to-br from-[#FFF0A6] via-[#FFD700] to-[#B88214] shadow-[0_0_18px_rgba(255,215,0,0.42)]'
                        : 'bg-white/10 hover:bg-[#FFD700]/35'
                    }`}
                  >
                    <div
                      className={`flex h-[62px] min-w-[132px] flex-col justify-center rounded-[15px] px-3.5 py-2 backdrop-blur-md ${
                        selected ? 'bg-[#171308]' : 'bg-[#101012]/90'
                      }`}
                    >
                      <span
                        className={`truncate text-[13px] font-extrabold ${
                          selected ? 'text-[#FFD700]' : 'text-white'
                        }`}
                      >
                        {preset.name}
                      </span>
                      <span className="mt-0.5 truncate text-[10px] font-medium text-[#8E8E93]">
                        {preset.tagline}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Play Speed 50-200% default 100% */}
          <div className="rounded-[16px] border border-white/10 bg-[#101012]/85 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-bold text-white">Play Speed</span>
              <span className="font-mono-tabular text-[13px] font-black text-[#FFD700]">
                {settings.playSpeed}%
              </span>
            </div>
            <GoldSlider
              ariaLabel="Play Speed"
              min={50}
              max={200}
              value={settings.playSpeed}
              onChange={(val) => update({playSpeed: val})}
            />
            <div className="mt-1.5 flex justify-between font-mono-tabular text-[10px] text-[#6E6E73]">
              <span>50%</span>
              <span>100%</span>
              <span>200%</span>
            </div>
          </div>

          {/* 2. Distort toggle + slider 0-100 default 10 */}
          <div className="rounded-[16px] border border-white/10 bg-[#101012]/85 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-bold text-white">Distort</p>
                <p className="font-mono-tabular text-[11px] font-semibold text-[#FFD700]">
                  {settings.distortEnabled ? `${settings.distort}%` : 'Off'}
                </p>
              </div>
              <GoldToggle
                checked={settings.distortEnabled}
                label="Toggle Distort"
                onToggle={() => update({distortEnabled: !settings.distortEnabled})}
              />
            </div>
            <GoldSlider
              ariaLabel="Distort Amount"
              min={0}
              max={100}
              value={settings.distort}
              disabled={!settings.distortEnabled}
              onChange={(val) => update({distort: val, distortEnabled: true})}
            />
          </div>

          {/* 3. Reverb toggle + slider 0-100 default 10 */}
          <div className="rounded-[16px] border border-white/10 bg-[#101012]/85 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-bold text-white">Reverb</p>
                <p className="font-mono-tabular text-[11px] font-semibold text-[#FFD700]">
                  {settings.reverbEnabled ? `${settings.reverb}%` : 'Off'}
                </p>
              </div>
              <GoldToggle
                checked={settings.reverbEnabled}
                label="Toggle Reverb"
                onToggle={() => update({reverbEnabled: !settings.reverbEnabled})}
              />
            </div>
            <GoldSlider
              ariaLabel="Reverb Amount"
              min={0}
              max={100}
              value={settings.reverb}
              disabled={!settings.reverbEnabled}
              onChange={(val) => update({reverb: val, reverbEnabled: true})}
            />
          </div>

          {/* 4. Delay toggle + 2 BIG CIRCLE KNOBS: Time & Intensity */}
          <div className="rounded-[16px] border border-white/10 bg-[#101012]/85 p-4 backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-bold text-white">Delay</p>
                <p className="text-[11px] font-medium text-[#8E8E93]">
                  {settings.delayEnabled
                    ? `Time ${settings.delayTime} • Intensity ${settings.delayIntensity}`
                    : 'Turn on to dial echo knobs'}
                </p>
              </div>
              <GoldToggle
                checked={settings.delayEnabled}
                label="Toggle Delay"
                onToggle={() => update({delayEnabled: !settings.delayEnabled})}
              />
            </div>

            <div className="flex items-center justify-around py-1">
              <RotaryKnob
                label="Time"
                value={settings.delayTime}
                disabled={!settings.delayEnabled}
                onChange={(val) => update({delayTime: val, delayEnabled: true})}
              />
              <RotaryKnob
                label="Intensity"
                value={settings.delayIntensity}
                disabled={!settings.delayEnabled}
                onChange={(val) => update({delayIntensity: val, delayEnabled: true})}
              />
            </div>
          </div>

          {/* 5. Pitch -12 to +12 default 0 */}
          <div className="rounded-[16px] border border-white/10 bg-[#101012]/85 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-bold text-white">Pitch</span>
              <span className="font-mono-tabular text-[13px] font-black text-[#FFD700]">
                {settings.pitch > 0 ? `+${settings.pitch}` : settings.pitch} st
              </span>
            </div>
            <GoldSlider
              ariaLabel="Pitch semitones"
              min={-12}
              max={12}
              value={settings.pitch}
              onChange={(val) => update({pitch: val})}
            />
            <div className="mt-1.5 flex justify-between font-mono-tabular text-[10px] text-[#6E6E73]">
              <span>-12</span>
              <span>0</span>
              <span>+12</span>
            </div>
          </div>

          {/* 6. Low Pass Filter default 0 */}
          <div className="rounded-[16px] border border-white/10 bg-[#101012]/85 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-bold text-white">Low Pass Filter</span>
              <span className="font-mono-tabular text-[13px] font-black text-[#FFD700]">
                {settings.lowPass}
              </span>
            </div>
            <GoldSlider
              ariaLabel="Low Pass Filter"
              min={0}
              max={100}
              value={settings.lowPass}
              onChange={(val) => update({lowPass: val})}
            />
          </div>

          {/* 7. High Pass Filter default 0 */}
          <div className="rounded-[16px] border border-white/10 bg-[#101012]/85 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-bold text-white">High Pass Filter</span>
              <span className="font-mono-tabular text-[13px] font-black text-[#FFD700]">
                {settings.highPass}
              </span>
            </div>
            <GoldSlider
              ariaLabel="High Pass Filter"
              min={0}
              max={100}
              value={settings.highPass}
              onChange={(val) => update({highPass: val})}
            />
          </div>
        </div>
      </div>

      {/* Bottom Mini Player: [Play] + [Waveform gold/grey] */}
      <footer className="fixed bottom-0 left-0 right-0 z-20 border-t border-[#FFD700]/25 bg-black/92 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-xl items-center gap-3.5">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF0A6] via-[#FFD700] to-[#C88E10] text-black shadow-[0_0_20px_rgba(255,215,0,0.48)] transition active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <p className="mb-1 truncate text-[11px] font-bold text-white/80">{songTitle}</p>
            <div
              ref={waveformRef}
              role="slider"
              tabIndex={0}
              aria-label="Waveform scrub"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration || 0)}
              aria-valuenow={Math.round(currentTime || 0)}
              onClick={(e) => handleSeekClientX(e.clientX)}
              onPointerMove={(e) => {
                if (e.buttons === 1) handleSeekClientX(e.clientX);
              }}
              onTouchMove={(e) => {
                if (e.touches[0]) handleSeekClientX(e.touches[0].clientX);
              }}
              className="flex h-7 cursor-pointer items-end justify-between gap-[2px] select-none"
            >
              {waveformBars.map((heightPct, i) => {
                const barPct = (i + 1) / waveformBars.length;
                const filled = progressRatio > 0 && barPct <= progressRatio + 0.015;
                return (
                  <span
                    key={i}
                    style={{
                      height: `${heightPct}%`,
                      animationDelay: `${(i % 8) * 0.09}s`,
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    }}
                    className={`w-full rounded-full ${isPlaying ? 'waveform-bar-anim' : ''} ${
                      filled
                        ? 'bg-gradient-to-t from-[#D49818] via-[#FFD700] to-[#FFF0A6] shadow-[0_0_6px_rgba(255,215,0,0.65)]'
                        : 'bg-[#2C2C2E]'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
