let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playWinChime(type: 'startup' | 'notify' | 'click', volumePercent: number) {
  if (volumePercent <= 0) return;
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const vol = (volumePercent / 100) * 0.08;
    const now = ctx.currentTime;

    if (type === 'notify') {
      const notes = [587.33, 880]; // D5 -> A5 gentle Win11 bell
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.001, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(vol, now + i * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.38);
      });
    } else if (type === 'startup') {
      // Soft ambient major 9th chord reminiscent of Win11 chime
      const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        gain.gain.setValueAtTime(0.001, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(vol * 0.7, now + i * 0.07 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.95);
      });
    }
  } catch {
    // Ignore audio context autoplay restrictions
  }
}
