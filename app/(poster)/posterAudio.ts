let sfxContext: AudioContext | null = null;

function getSfxContext() {
  if (typeof window === "undefined") return null;
  const AudioCtor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sfxContext) {
    try {
      sfxContext = new AudioCtor();
    } catch {
      return null;
    }
  }
  if (sfxContext.state === "suspended") {
    void sfxContext.resume().catch(() => {});
  }
  return sfxContext;
}

export function playStampThud() {
  try {
    const ctx = getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.065);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  } catch {
    // Ignore audio restrictions.
  }
}

export function playCrownChime() {
  try {
    const ctx = getSfxContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [freq, level, decay] of [
      [880, 0.07, 0.32],
      [1318.5, 0.045, 0.26],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + decay);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.02);
    }
  } catch {
    // Ignore audio restrictions.
  }
}
