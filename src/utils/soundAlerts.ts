let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioCtx) return sharedAudioCtx;

  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) return null;

  try {
    sharedAudioCtx = new AudioCtx();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export async function unlockAudioContext(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    // Play silent 1-sample buffer to ensure iOS/Safari audio hardware unlocks
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export interface SoundPlayResult {
  played: boolean;
  blocked: boolean;
}

async function ensurePlayableContext(): Promise<{ ctx: AudioContext | null; blocked: boolean }> {
  const ctx = getAudioContext();
  if (!ctx) return { ctx: null, blocked: false };

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return { ctx: null, blocked: true };
    }
  }

  if (ctx.state !== 'running') {
    return { ctx: null, blocked: true };
  }

  return { ctx, blocked: false };
}

/**
 * Pleasant ascending chime for "I'm OK" check-ins (C5 -> E5 -> G5).
 */
export async function playOkChime(): Promise<SoundPlayResult> {
  const { ctx, blocked } = await ensurePlayableContext();
  if (!ctx) return { played: false, blocked };

  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + 0.45);
    });

    return { played: true, blocked: false };
  } catch {
    return { played: false, blocked: false };
  }
}

/**
 * Urgent repeating attention chime (3 crisp dual-tone pulses) for "Need Help".
 */
export async function playHelpAlert(): Promise<SoundPlayResult> {
  const { ctx, blocked } = await ensurePlayableContext();
  if (!ctx) return { played: false, blocked };

  try {
    const now = ctx.currentTime;
    const pulseOffsets = [0, 0.46, 0.92];

    pulseOffsets.forEach((offset) => {
      const start = now + offset;
      const oscPrimary = ctx.createOscillator();
      const oscHarmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      oscPrimary.type = 'triangle';
      oscPrimary.frequency.setValueAtTime(880, start);
      oscPrimary.frequency.setValueAtTime(698.46, start + 0.14);

      oscHarmonic.type = 'sine';
      oscHarmonic.frequency.setValueAtTime(1318.5, start);
      oscHarmonic.frequency.setValueAtTime(1046.5, start + 0.14);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.24, start + 0.02);
      gain.gain.setValueAtTime(0.22, start + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

      oscPrimary.connect(gain);
      oscHarmonic.connect(gain);
      gain.connect(ctx.destination);

      oscPrimary.start(start);
      oscHarmonic.start(start);
      oscPrimary.stop(start + 0.36);
      oscHarmonic.stop(start + 0.36);
    });

    return { played: true, blocked: false };
  } catch {
    return { played: false, blocked: false };
  }
}

export function triggerVibration(type: 'ok' | 'help'): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      if (type === 'help') {
        navigator.vibrate([300, 150, 300]);
      } else {
        navigator.vibrate([150]);
      }
    }
  } catch {
    // Ignore unsupported vibration environments
  }
}

export function getNotificationPermissionSafe(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermissionSafe(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserNotification(title: string, body: string, tag: string): void {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      tag,
    });
  } catch {
    // Ignore notification errors in restricted iframes/contexts
  }
}
