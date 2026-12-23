export interface SibaModSettings {
  activePresetId: string | null;
  stayOn: boolean;
  playSpeed: number; // 50 - 200 (%)
  distortEnabled: boolean;
  distort: number; // 0 - 100
  reverbEnabled: boolean;
  reverb: number; // 0 - 100
  delayEnabled: boolean;
  delayTime: number; // 0 - 100
  delayIntensity: number; // 0 - 100
  pitch: number; // -12 to +12 (semitones)
  lowPass: number; // 0 - 100 (0 = off / open)
  highPass: number; // 0 - 100 (0 = off / open)
}

export interface SibaModPreset {
  id: string;
  name: string;
  tagline: string;
  settings: Partial<Omit<SibaModSettings, 'stayOn' | 'activePresetId'>>;
}

export const DEFAULT_SIBAMOD_SETTINGS: SibaModSettings = {
  activePresetId: null,
  stayOn: false,
  playSpeed: 100,
  distortEnabled: false,
  distort: 10,
  reverbEnabled: false,
  reverb: 10,
  delayEnabled: false,
  delayTime: 0,
  delayIntensity: 0,
  pitch: 0,
  lowPass: 0,
  highPass: 0,
};

export const SIBAMOD_STORAGE_KEY = 'sibatune_sibamod_settings_v1';

export const SIBAMOD_PRESETS: SibaModPreset[] = [
  {
    id: 'sped-up',
    name: 'Sped Up',
    tagline: 'Brighter tempo boost',
    settings: {
      playSpeed: 122,
      pitch: 2,
      distortEnabled: false,
      reverbEnabled: false,
      delayEnabled: false,
      delayTime: 0,
      delayIntensity: 0,
      lowPass: 0,
      highPass: 0,
    },
  },
  {
    id: 'nightcore',
    name: 'Nightcore',
    tagline: 'High energy & pitch',
    settings: {
      playSpeed: 132,
      pitch: 4,
      distortEnabled: false,
      reverbEnabled: true,
      reverb: 18,
      delayEnabled: false,
      delayTime: 0,
      delayIntensity: 0,
      lowPass: 0,
      highPass: 12,
    },
  },
  {
    id: 'slowed-reverb',
    name: 'Slowed & Reverb',
    tagline: 'Dreamy late-night hall',
    settings: {
      playSpeed: 84,
      pitch: -2,
      distortEnabled: false,
      reverbEnabled: true,
      reverb: 68,
      delayEnabled: true,
      delayTime: 32,
      delayIntensity: 24,
      lowPass: 16,
      highPass: 0,
    },
  },
  {
    id: '8d',
    name: '8D',
    tagline: '360° moving surround',
    settings: {
      playSpeed: 100,
      pitch: 0,
      distortEnabled: false,
      reverbEnabled: true,
      reverb: 48,
      delayEnabled: true,
      delayTime: 22,
      delayIntensity: 26,
      lowPass: 6,
      highPass: 0,
    },
  },
  {
    id: 'bass-boost',
    name: 'Bass Boost',
    tagline: 'Deep club punch',
    settings: {
      playSpeed: 100,
      pitch: 0,
      distortEnabled: true,
      distort: 18,
      reverbEnabled: false,
      delayEnabled: false,
      delayTime: 0,
      delayIntensity: 0,
      lowPass: 28,
      highPass: 0,
    },
  },
  {
    id: 'vaporwave',
    name: 'Vaporwave',
    tagline: 'Warm nostalgic haze',
    settings: {
      playSpeed: 76,
      pitch: -3,
      distortEnabled: true,
      distort: 12,
      reverbEnabled: true,
      reverb: 74,
      delayEnabled: true,
      delayTime: 44,
      delayIntensity: 38,
      lowPass: 34,
      highPass: 8,
    },
  },
  {
    id: 'slowed',
    name: 'Slowed',
    tagline: 'Smooth laid-back groove',
    settings: {
      playSpeed: 82,
      pitch: -1,
      distortEnabled: false,
      reverbEnabled: false,
      delayEnabled: false,
      delayTime: 0,
      delayIntensity: 0,
      lowPass: 10,
      highPass: 0,
    },
  },
  {
    id: 'daycore',
    name: 'Daycore',
    tagline: 'Heavy slowed atmosphere',
    settings: {
      playSpeed: 78,
      pitch: -4,
      distortEnabled: false,
      reverbEnabled: true,
      reverb: 55,
      delayEnabled: false,
      delayTime: 0,
      delayIntensity: 0,
      lowPass: 20,
      highPass: 0,
    },
  },
  {
    id: 'muffled',
    name: 'Muffled',
    tagline: 'Under-water low pass',
    settings: {
      playSpeed: 96,
      pitch: 0,
      distortEnabled: false,
      reverbEnabled: true,
      reverb: 42,
      delayEnabled: false,
      delayTime: 0,
      delayIntensity: 0,
      lowPass: 78,
      highPass: 0,
    },
  },
  {
    id: 'deep',
    name: 'Deep',
    tagline: 'Dark lowered vocal',
    settings: {
      playSpeed: 94,
      pitch: -6,
      distortEnabled: true,
      distort: 14,
      reverbEnabled: true,
      reverb: 28,
      delayEnabled: false,
      delayTime: 0,
      delayIntensity: 0,
      lowPass: 18,
      highPass: 0,
    },
  },
  {
    id: 'chipmunk',
    name: 'Chipmunk',
    tagline: 'Ultra high pitch shift',
    settings: {
      playSpeed: 120,
      pitch: 8,
      distortEnabled: false,
      reverbEnabled: false,
      delayEnabled: false,
      delayTime: 0,
      delayIntensity: 0,
      lowPass: 0,
      highPass: 18,
    },
  },
  {
    id: 'echo',
    name: 'Echo',
    tagline: 'Stadium bounce delay',
    settings: {
      playSpeed: 100,
      pitch: 0,
      distortEnabled: false,
      reverbEnabled: true,
      reverb: 36,
      delayEnabled: true,
      delayTime: 58,
      delayIntensity: 62,
      lowPass: 0,
      highPass: 6,
    },
  },
];

export function isSibaModModified(settings: SibaModSettings): boolean {
  return Boolean(
    settings.activePresetId ||
      settings.playSpeed !== 100 ||
      settings.pitch !== 0 ||
      settings.distortEnabled ||
      settings.reverbEnabled ||
      settings.delayEnabled ||
      settings.delayTime > 0 ||
      settings.delayIntensity > 0 ||
      settings.lowPass > 0 ||
      settings.highPass > 0,
  );
}

export function loadSibaModSettings(): SibaModSettings {
  try {
    const raw = localStorage.getItem(SIBAMOD_STORAGE_KEY);
    if (!raw) return {...DEFAULT_SIBAMOD_SETTINGS};
    const parsed = JSON.parse(raw) as Partial<SibaModSettings>;
    if (!parsed.stayOn) return {...DEFAULT_SIBAMOD_SETTINGS};
    return {
      ...DEFAULT_SIBAMOD_SETTINGS,
      ...parsed,
      stayOn: true,
    };
  } catch {
    return {...DEFAULT_SIBAMOD_SETTINGS};
  }
}

export function saveSibaModSettings(settings: SibaModSettings): void {
  try {
    if (settings.stayOn) {
      localStorage.setItem(SIBAMOD_STORAGE_KEY, JSON.stringify(settings));
    } else {
      localStorage.removeItem(SIBAMOD_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const k = Math.max(0, amount) * 1.4;
  const samples = 2048;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = k <= 0.1 ? x : ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

function createHallImpulse(ctx: AudioContext, durationSec = 2.4, decay = 2.8): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      // Slight pre-delay softness + smooth stereo noise tail
      const attack = Math.min(1, i / (rate * 0.015));
      data[i] = (Math.random() * 2 - 1) * env * attack;
    }
  }
  return impulse;
}

class SibaModAudioEngine {
  private ctx: AudioContext | null = null;
  private sourceEl: HTMLAudioElement | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private lowPassFilter: BiquadFilterNode | null = null;
  private highPassFilter: BiquadFilterNode | null = null;
  private distortNode: WaveShaperNode | null = null;
  private distortDry: GainNode | null = null;
  private distortWet: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWet: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayWet: GainNode | null = null;
  private panner: StereoPannerNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private lastDistortAmount = -1;
  private active = false;

  public ensureAttached(audio: HTMLAudioElement | null): boolean {
    if (!audio) return false;
    if (this.sourceEl === audio && this.ctx && this.masterGain) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return true;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);

      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf';
      bass.frequency.value = 88;
      bass.gain.value = 0;

      const lowPass = ctx.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = 20000;
      lowPass.Q.value = 0.7;

      const highPass = ctx.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = 20;
      highPass.Q.value = 0.7;

      const distortDry = ctx.createGain();
      distortDry.gain.value = 1;
      const distortWet = ctx.createGain();
      distortWet.gain.value = 0;
      const distort = ctx.createWaveShaper();
      distort.curve = makeDistortionCurve(0);
      distort.oversample = '2x';

      const preFxBus = ctx.createGain();
      preFxBus.gain.value = 1;

      const dryGain = ctx.createGain();
      dryGain.gain.value = 1;

      const reverb = ctx.createConvolver();
      reverb.buffer = createHallImpulse(ctx);
      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0;

      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.001;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0;

      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const master = ctx.createGain();
      master.gain.value = 1;

      // Wire serial filters -> wet/dry distortion -> preFxBus
      source.connect(bass);
      bass.connect(lowPass);
      lowPass.connect(highPass);

      highPass.connect(distortDry);
      distortDry.connect(preFxBus);

      highPass.connect(distort);
      distort.connect(distortWet);
      distortWet.connect(preFxBus);

      // Parallel Dry + Reverb + Delay -> Panner -> Master -> Destination
      preFxBus.connect(dryGain);
      preFxBus.connect(reverb);
      reverb.connect(reverbWet);

      preFxBus.connect(delay);
      delay.connect(delayFeedback);
      delayFeedback.connect(delay);
      delay.connect(delayWet);

      if (panner) {
        dryGain.connect(panner);
        reverbWet.connect(panner);
        delayWet.connect(panner);
        panner.connect(master);

        const osc = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 0.16; // smooth 8D circle orbit (~6.2s per sweep)
        lfoGain.gain.value = 0;
        osc.connect(lfoGain);
        lfoGain.connect(panner.pan);
        osc.start();
        this.lfoOsc = osc;
        this.lfoGain = lfoGain;
      } else {
        dryGain.connect(master);
        reverbWet.connect(master);
        delayWet.connect(master);
      }

      master.connect(ctx.destination);

      this.ctx = ctx;
      this.sourceEl = audio;
      this.sourceNode = source;
      this.bassFilter = bass;
      this.lowPassFilter = lowPass;
      this.highPassFilter = highPass;
      this.distortNode = distort;
      this.distortDry = distortDry;
      this.distortWet = distortWet;
      this.dryGain = dryGain;
      this.reverbNode = reverb;
      this.reverbWet = reverbWet;
      this.delayNode = delay;
      this.delayFeedback = delayFeedback;
      this.delayWet = delayWet;
      this.panner = panner;
      this.masterGain = master;
      this.active = true;
      return true;
    } catch {
      return false;
    }
  }

  public applySettings(audio: HTMLAudioElement | null, settings: SibaModSettings): void {
    if (!audio) return;

    // 1. Speed + Pitch (always instant on HTMLAudioElement even before AudioContext starts)
    const speedRatio = Math.max(0.5, Math.min(2, settings.playSpeed / 100));
    const pitchRatio = Math.pow(2, Math.max(-12, Math.min(12, settings.pitch)) / 12);
    const effectiveRate = Math.max(0.35, Math.min(2.5, speedRatio * pitchRatio));
    const wantsPitchShift = Math.abs(settings.pitch) > 0.01;
    try {
      const el = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        mozPreservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      const preserve = !wantsPitchShift;
      if ('preservesPitch' in el) el.preservesPitch = preserve;
      if ('mozPreservesPitch' in el) el.mozPreservesPitch = preserve;
      if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = preserve;
      audio.playbackRate = effectiveRate;
    } catch {
      // ignore unsupported rate environments
    }

    // 2. Attach Web Audio graph lazily when user modifies any DSP setting OR if already attached
    const needsGraph =
      this.active ||
      settings.distortEnabled ||
      settings.reverbEnabled ||
      settings.delayEnabled ||
      settings.delayTime > 0 ||
      settings.delayIntensity > 0 ||
      settings.lowPass > 0 ||
      settings.highPass > 0 ||
      settings.activePresetId === 'bass-boost' ||
      settings.activePresetId === '8d';

    if (!needsGraph) return;
    if (!this.ensureAttached(audio) || !this.ctx) return;

    const now = this.ctx.currentTime;
    const smooth = 0.025;

    // Subtle Bass Boost shelf for Bass Boost / Deep presets
    if (this.bassFilter) {
      const targetBass =
        settings.activePresetId === 'bass-boost'
          ? 12.5
          : settings.activePresetId === 'deep'
            ? 6.5
            : 0;
      this.bassFilter.gain.setTargetAtTime(targetBass, now, smooth);
    }

    // Low Pass Filter: 0 => 20000Hz (bypass), 100 => 260Hz (heavy muffled)
    if (this.lowPassFilter) {
      const lpNorm = Math.max(0, Math.min(1, settings.lowPass / 100));
      const lpFreq =
        lpNorm <= 0.005 ? 20000 : 20000 * Math.pow(260 / 20000, Math.pow(lpNorm, 0.85));
      this.lowPassFilter.frequency.setTargetAtTime(lpFreq, now, smooth);
    }

    // High Pass Filter: 0 => 20Hz (bypass), 100 => 3200Hz (thin/radio)
    if (this.highPassFilter) {
      const hpNorm = Math.max(0, Math.min(1, settings.highPass / 100));
      const hpFreq =
        hpNorm <= 0.005 ? 20 : 20 * Math.pow(3200 / 20, Math.pow(hpNorm, 0.82));
      this.highPassFilter.frequency.setTargetAtTime(hpFreq, now, smooth);
    }

    // Distortion wet/dry
    if (this.distortNode && this.distortDry && this.distortWet) {
      const amount = settings.distortEnabled ? Math.max(0, Math.min(100, settings.distort)) : 0;
      if (Math.abs(amount - this.lastDistortAmount) >= 1) {
        this.distortNode.curve = makeDistortionCurve(amount);
        this.lastDistortAmount = amount;
      }
      const wet = settings.distortEnabled ? Math.min(0.85, amount / 100) : 0;
      this.distortWet.gain.setTargetAtTime(wet, now, smooth);
      this.distortDry.gain.setTargetAtTime(1 - wet * 0.55, now, smooth);
    }

    // Reverb wet send
    if (this.reverbWet && this.dryGain) {
      const revNorm = settings.reverbEnabled ? Math.max(0, Math.min(1, settings.reverb / 100)) : 0;
      this.reverbWet.gain.setTargetAtTime(revNorm * 1.15, now, smooth);
      this.dryGain.gain.setTargetAtTime(1 - revNorm * 0.28, now, smooth);
    }

    // Delay Time + Intensity (auto-active if toggled on OR user drags knobs > 0)
    if (this.delayNode && this.delayFeedback && this.delayWet) {
      const isDelayOn =
        settings.delayEnabled && (settings.delayTime > 0 || settings.delayIntensity > 0);
      const dTime = isDelayOn ? Math.max(0.04, (settings.delayTime / 100) * 0.88) : 0.001;
      const dInt = isDelayOn ? Math.max(0, Math.min(1, settings.delayIntensity / 100)) : 0;
      this.delayNode.delayTime.setTargetAtTime(dTime, now, 0.04);
      this.delayFeedback.gain.setTargetAtTime(dInt * 0.72, now, smooth);
      this.delayWet.gain.setTargetAtTime(dInt * 0.78, now, smooth);
    }

    // 8D Orbit Panning LFO
    if (this.lfoGain && this.panner) {
      const is8D = settings.activePresetId === '8d';
      this.lfoGain.gain.setTargetAtTime(is8D ? 0.92 : 0, now, 0.12);
      if (!is8D) {
        this.panner.pan.setTargetAtTime(0, now, 0.08);
      }
    }

    // Slight headroom compensation when multiple loud FX stack
    if (this.masterGain) {
      const isBass = settings.activePresetId === 'bass-boost';
      this.masterGain.gain.setTargetAtTime(isBass ? 0.86 : 1, now, smooth);
    }
  }

  public resumeIfNeeded(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }
}

export const sibaModEngine = new SibaModAudioEngine();
