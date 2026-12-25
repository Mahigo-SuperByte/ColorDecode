/**
 * Lightweight Web Audio API UI sound synthesizer.
 * Zero external audio assets — crisp tactile clicks, descending "back" chimes,
 * ascending "open/forward" tones, toggles, copy/decode success bells, and soft errors.
 */

const STORAGE_KEY = 'colordecode_sound_enabled_v1';

let audioCtx: AudioContext | null = null;
let cachedEnabled: boolean | null = null;

export function isSoundEnabled(): boolean {
  if (cachedEnabled !== null) return cachedEnabled;
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cachedEnabled = raw === null ? true : raw === '1';
    return cachedEnabled;
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  cachedEnabled = enabled;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!isSoundEnabled()) return null;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) {
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(opts: {
  freqStart: number;
  freqEnd?: number;
  duration: number;
  gain?: number;
  type?: OscillatorType;
  delay?: number;
}): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const {
    freqStart,
    freqEnd = freqStart,
    duration,
    gain = 0.08,
    type = 'sine',
    delay = 0,
  } = opts;

  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    // Crisp attack + smooth exponential release to prevent clicks/pops
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // Ignore audio scheduling errors in restricted environments
  }
}

/** Crisp tactile click for primary buttons and inputs. */
export function playClick(): void {
  playTone({ freqStart: 560, freqEnd: 280, duration: 0.045, gain: 0.075, type: 'triangle' });
}

/** Subtle light tick for tabs, layer switches, and checkboxes. */
export function playToggle(): void {
  playTone({ freqStart: 780, freqEnd: 640, duration: 0.032, gain: 0.055, type: 'sine' });
}

/** Up-to-down descending chime for Back, Close, Clear, Reset, and Zoom Out buttons. */
export function playBack(): void {
  playTone({ freqStart: 580, freqEnd: 300, duration: 0.11, gain: 0.075, type: 'triangle' });
  playTone({
    freqStart: 380,
    freqEnd: 210,
    duration: 0.12,
    gain: 0.05,
    type: 'sine',
    delay: 0.05,
  });
}

/** Down-to-up ascending tone for Open, Camera, and Zoom In buttons. */
export function playForward(): void {
  playTone({ freqStart: 340, freqEnd: 580, duration: 0.095, gain: 0.07, type: 'triangle' });
  playTone({
    freqStart: 520,
    freqEnd: 740,
    duration: 0.09,
    gain: 0.045,
    type: 'sine',
    delay: 0.04,
  });
}

/** Pleasant rising harmonic bell for Copy and successful barcode decoding. */
export function playSuccess(): void {
  playTone({ freqStart: 523.25, freqEnd: 523.25, duration: 0.11, gain: 0.065, type: 'sine' });
  playTone({
    freqStart: 783.99,
    freqEnd: 783.99,
    duration: 0.18,
    gain: 0.07,
    type: 'sine',
    delay: 0.07,
  });
}

/** Soft low double-thud for decode failures or unsupported dropped files. */
export function playError(): void {
  playTone({ freqStart: 240, freqEnd: 185, duration: 0.09, gain: 0.075, type: 'triangle' });
  playTone({
    freqStart: 195,
    freqEnd: 145,
    duration: 0.12,
    gain: 0.07,
    type: 'triangle',
    delay: 0.085,
  });
}
