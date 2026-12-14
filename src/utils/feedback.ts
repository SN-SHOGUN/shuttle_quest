import confetti from 'canvas-confetti';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function triggerHaptic(pattern: number | number[] = 18): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported devices
    }
  }
}

export function playTone(
  type: 'coin' | 'session' | 'chest' | 'pr' | 'shop',
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playNote = (freq: number, start: number, duration: number, oscType: OscillatorType = 'triangle', gainPeak = 0.12) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = oscType;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (type === 'coin') {
    playNote(987.77, now, 0.09, 'sine', 0.12); // B5
    playNote(1318.51, now + 0.06, 0.16, 'sine', 0.12); // E6
  } else if (type === 'session') {
    playNote(523.25, now, 0.1, 'triangle', 0.14); // C5
    playNote(659.25, now + 0.08, 0.1, 'triangle', 0.14); // E5
    playNote(783.99, now + 0.16, 0.12, 'triangle', 0.14); // G5
    playNote(1046.5, now + 0.24, 0.28, 'triangle', 0.16); // C6
  } else if (type === 'chest') {
    playNote(587.33, now, 0.12, 'sine', 0.14);
    playNote(739.99, now + 0.1, 0.12, 'sine', 0.14);
    playNote(880.0, now + 0.2, 0.14, 'sine', 0.14);
    playNote(1174.66, now + 0.3, 0.32, 'triangle', 0.16);
  } else if (type === 'pr') {
    playNote(659.25, now, 0.09, 'square', 0.08);
    playNote(987.77, now + 0.08, 0.18, 'square', 0.08);
  } else if (type === 'shop') {
    playNote(783.99, now, 0.08, 'sine', 0.1);
    playNote(1046.5, now + 0.07, 0.15, 'sine', 0.1);
  }
}

export function fireConfetti(kind: 'session' | 'finale' = 'session'): void {
  if (prefersReducedMotion()) return;
  if (kind === 'finale') {
    confetti({
      particleCount: 120,
      spread: 90,
      origin: { y: 0.6 },
      colors: ['#22D3EE', '#E879F9', '#A3E635', '#FACC15'],
    });
    return;
  }
  confetti({
    particleCount: 55,
    spread: 65,
    origin: { y: 0.7 },
    colors: ['#22D3EE', '#E879F9', '#A3E635'],
  });
}
