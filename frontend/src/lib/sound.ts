// Kitchen alert: a synthesized triple "pling" via Web Audio — no audio asset needed.
let ctx: AudioContext | null = null;

function ensureCtx(): AudioContext {
  if (!ctx) {
    const Ctor =
      window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function beep(times = 3): void {
  try {
    const audio = ensureCtx();
    const now = audio.currentTime;
    for (let i = 0; i < times; i++) {
      const t = now + i * 0.38;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.setValueAtTime(660, t + 0.16);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.3, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    }
  } catch {
    // no Web Audio — the visual toast still fires
  }
}
