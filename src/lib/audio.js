/**
 * Shared AudioContext + the end-of-session chime. All sound is generated — no files.
 */
let ctx = null;

export function getCtx() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  } catch {
    return null;
  }
}

/** Browsers allow audio only after a user gesture; call from a click/keypress. */
export function unlockAudio() {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume();
}

// Bell partials (ratio, level, decay seconds) — slightly inharmonic like a real bell.
const PARTIALS = [
  [1, 1, 3.2],
  [2, 0.42, 2.2],
  [2.76, 0.28, 1.6],
  [5.4, 0.1, 0.8],
];

function bell(c, out, freq, t, level) {
  PARTIALS.forEach(([ratio, amp, decay]) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * ratio;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level * amp, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + decay + 0.05);
  });
}

/**
 * Two-note bell chime.
 * kind 'work'  → work finished: descending  C6 → G5 ("time to rest")
 * kind 'break' → break finished: ascending G5 → C6 ("let's go")
 */
export function playChime(kind = 'work') {
  const c = getCtx();
  if (!c) return;
  const out = c.createGain();
  out.gain.value = 0.9;
  // small echo for a sense of space
  const delay = c.createDelay(1);
  delay.delayTime.value = 0.22;
  const fb = c.createGain();
  fb.gain.value = 0.22;
  const tone = c.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 3200;
  out.connect(c.destination);
  out.connect(delay);
  delay.connect(tone).connect(fb).connect(delay);
  tone.connect(c.destination);

  const [first, second] = kind === 'work' ? [1046.5, 783.99] : [783.99, 1046.5];
  const t = c.currentTime + 0.03;
  bell(c, out, first, t, 0.26);
  bell(c, out, second, t + 0.5, 0.26);
  setTimeout(() => out.disconnect(), 4500);
}

/** One soft bell for a finished habit. */
export function playBell() {
  const c = getCtx();
  if (!c) return;
  const out = c.createGain();
  out.gain.value = 0.7;
  out.connect(c.destination);
  bell(c, out, 1318.5, c.currentTime + 0.02, 0.16);
  setTimeout(() => out.disconnect(), 4000);
}
