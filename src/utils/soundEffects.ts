// Multi-Pack Executive Sound Effects (100% Web Audio API Synthesizer - Zero Audio Asset Weight)

export type SoundPackId = 'liquid_glass' | 'executive_chime' | 'titanium_tap' | 'studio_deep';

export interface SoundPackInfo {
  id: SoundPackId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
}

export const SOUND_PACKS: SoundPackInfo[] = [
  {
    id: 'liquid_glass',
    nameAr: 'زجاجي سائل (Sapphire Glass)',
    nameEn: 'Sapphire Liquid Glass',
    descAr: 'نغمات حديثة فائقة النقاء مستوحاة من أنظمة الهواتف الرائدة',
    descEn: 'Modern ultra-clean harmonic glass tones',
  },
  {
    id: 'executive_chime',
    nameAr: 'رنين تنفيذي فاخر',
    nameEn: 'Executive Chime',
    descAr: 'رنين متزن وأنيق للمواعيد والمهام الهامة',
    descEn: 'Crisp warm chord progressions for high-focus work',
  },
  {
    id: 'titanium_tap',
    nameAr: 'تيتانيوم صامت ومختصر',
    nameEn: 'Minimal Titanium Tap',
    descAr: 'نقرات هندسية سريعة ومكتومة بدون إزعاج',
    descEn: 'Ultra-short tactile clicks with minimal resonance',
  },
  {
    id: 'studio_deep',
    nameAr: 'استوديو عميق (Deep Bass)',
    nameEn: 'Studio Deep Sub',
    descAr: 'ترددات دافئة وعميقة ذات طابع سينمائي هادئ',
    descEn: 'Warm low-frequency studio sub-harmonics',
  },
];

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  try {
    return localStorage.getItem('mudeeri_sound_enabled') !== 'false';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem('mudeeri_sound_enabled', enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function getSoundPack(): SoundPackId {
  try {
    const saved = localStorage.getItem('mudeeri_sound_pack') as SoundPackId | null;
    if (saved && SOUND_PACKS.some((p) => p.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'liquid_glass';
}

export function setSoundPack(pack: SoundPackId): void {
  try {
    localStorage.setItem('mudeeri_sound_pack', pack);
  } catch {
    // ignore
  }
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number | null,
  delay: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + delay;

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  if (freqEnd !== null) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.02, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playTaskCompleteSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const pack = getSoundPack();

  try {
    if (pack === 'liquid_glass') {
      playTone(ctx, 587.33, null, 0, 0.16, 0.11, 'sine');
      playTone(ctx, 880, null, 0.07, 0.24, 0.13, 'triangle');
      playTone(ctx, 1174.66, null, 0.14, 0.35, 0.09, 'sine');
    } else if (pack === 'executive_chime') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
        playTone(ctx, f, null, idx * 0.07, 0.28, 0.1, 'sine')
      );
    } else if (pack === 'titanium_tap') {
      playTone(ctx, 740, 1100, 0, 0.07, 0.08, 'triangle');
      playTone(ctx, 1320, 1480, 0.06, 0.08, 0.07, 'sine');
    } else {
      playTone(ctx, 220, null, 0, 0.25, 0.14, 'sine');
      playTone(ctx, 329.63, null, 0.08, 0.32, 0.12, 'triangle');
      playTone(ctx, 440, null, 0.16, 0.42, 0.1, 'sine');
    }
  } catch {
    // silent fail
  }
}

export function playStreakSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const pack = getSoundPack();
    const notes =
      pack === 'studio_deep'
        ? [261.63, 329.63, 392.0, 523.25]
        : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone(ctx, freq, null, i * 0.08, 0.36, 0.1, i === 3 ? 'triangle' : 'sine');
    });
  } catch {
    // silent fail
  }
}

export function playMicStartSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const pack = getSoundPack();
    if (pack === 'studio_deep') {
      playTone(ctx, 260, 440, 0, 0.18, 0.12, 'sine');
      playTone(ctx, 390, 580, 0.05, 0.16, 0.08, 'triangle');
    } else if (pack === 'titanium_tap') {
      playTone(ctx, 640, 960, 0, 0.09, 0.09, 'sine');
    } else {
      playTone(ctx, 440, 740, 0, 0.15, 0.1, 'sine');
      playTone(ctx, 880, 1180, 0.06, 0.16, 0.07, 'sine');
    }
  } catch {
    // silent fail
  }
}

export function playMicEndSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const pack = getSoundPack();
    if (pack === 'studio_deep') {
      playTone(ctx, 380, 210, 0, 0.18, 0.1, 'sine');
    } else {
      playTone(ctx, 680, 380, 0, 0.14, 0.08, 'sine');
    }
  } catch {
    // silent fail
  }
}

export function playClickSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const pack = getSoundPack();
    if (pack === 'titanium_tap') {
      playTone(ctx, 900, 420, 0, 0.028, 0.045, 'triangle');
    } else if (pack === 'studio_deep') {
      playTone(ctx, 280, 160, 0, 0.045, 0.06, 'sine');
    } else if (pack === 'executive_chime') {
      playTone(ctx, 780, 620, 0, 0.035, 0.04, 'sine');
    } else {
      playTone(ctx, 840, 520, 0, 0.032, 0.04, 'sine');
    }
  } catch {
    // silent fail
  }
}

export function previewSoundPack(pack: SoundPackId): void {
  setSoundPack(pack);
  setSoundEnabled(true);
  playTaskCompleteSound();
}
