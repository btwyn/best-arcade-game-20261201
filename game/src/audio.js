// Synthesized WebAudio: no audio files, everything is oscillators.
export function createAudio() {
  let ctx = null; let muted = false;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur);
  }
  return {
    shoot() { tone(880, 0.07, 'square', 0.05, 440); },
    hit() { tone(220, 0.12, 'sawtooth', 0.09, 90); },
    pickup() { tone(660, 0.09, 'sine', 0.09, 1320); },
    quest() { tone(523, 0.1, 'sine', 0.09); setTimeout(() => tone(784, 0.14, 'sine', 0.09), 90); },
    dash() { tone(300, 0.12, 'sine', 0.07, 900); },
    hurt() { tone(160, 0.25, 'sawtooth', 0.12, 60); },
    gate() { tone(440, 0.3, 'sine', 0.1, 880); },
    over() { [392, 311, 233].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.1), i * 160)); },
    toggleMute() { muted = !muted; return muted; },
  };
}
