/**
 * The sound of a finished task: a string of firecrackers, then three soft festival shells.
 * All generated, like the rest of the audio. The timings are shared with
 * components/Firecrackers.jsx so that every pop you hear is one you see.
 */
import { getCtx } from './audio.js';

/** Seconds after the button press at which each firecracker on the string goes off. */
export const POP_TIMES = [
  0.1, 0.16, 0.25, 0.29, 0.38, 0.43, 0.47, 0.56, 0.6, 0.69, 0.73, 0.82, 0.86, 0.98,
];

/** The three rockets: when each leaves the ground and when it opens, in seconds. */
export const SHELL_TIMES = [
  { launch: 0.3, open: 1.0 },
  { launch: 0.52, open: 1.27 },
  { launch: 0.78, open: 1.55 },
];

const TAIL = 0.85; // how long a shell sizzles
const LEVEL = 0.62; // output level after the compressor; peaks land around 0.35

const rand = (a, b) => a + Math.random() * (b - a);

let noise = null; // one second of white noise, reused for every sound

function noiseBuffer(c) {
  if (!noise || noise.sampleRate !== c.sampleRate) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

export function playCrackers() {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});

  const nodes = [];
  const keep = (node) => {
    nodes.push(node);
    return node;
  };

  const mix = keep(c.createGain());
  const comp = keep(c.createDynamicsCompressor());
  comp.threshold.value = -20;
  comp.knee.value = 18;
  comp.ratio.value = 5;
  comp.attack.value = 0.002;
  comp.release.value = 0.12;
  const out = keep(c.createGain());
  out.gain.value = LEVEL;
  mix.connect(comp).connect(out).connect(c.destination);

  /** A gain that jumps to `level` and dies away over `decay` seconds, placed at `pan`. */
  const envelope = (t, level, attack, decay, pan) => {
    const g = keep(c.createGain());
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    if (c.createStereoPanner) {
      const p = keep(c.createStereoPanner());
      p.pan.value = pan;
      g.connect(p).connect(mix);
    } else {
      g.connect(mix);
    }
    return g;
  };

  const noiseHit = (t, length, type, freq, q, dest) => {
    const src = keep(c.createBufferSource());
    src.buffer = noiseBuffer(c);
    src.loop = true;
    src.playbackRate.value = rand(0.85, 1.2);
    const f = keep(c.createBiquadFilter());
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    src.connect(f).connect(dest);
    src.start(t, Math.random() * 0.9);
    src.stop(t + length);
  };

  const thump = (t, from, to, length, dest) => {
    const osc = keep(c.createOscillator());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    osc.connect(dest);
    osc.start(t);
    osc.stop(t + length + 0.05);
  };

  const pop = (t, level, pan) => {
    const decay = rand(0.025, 0.06);
    noiseHit(t, decay + 0.03, 'bandpass', rand(1300, 3000), 0.8, envelope(t, level, 0.001, decay, pan));
    thump(t, rand(210, 280), 95, 0.05, envelope(t, level * 0.3, 0.002, 0.05, pan));
  };

  const shell = (t, pan) => {
    thump(t, 98, 42, 0.45, envelope(t, 0.5, 0.012, 0.5, pan));
    noiseHit(t, 0.35, 'lowpass', 320, 0.5, envelope(t, 0.4, 0.008, 0.28, pan));

    // The sizzle: airy noise chopped into tiny random grains.
    const sizzle = envelope(t + 0.08, 0.11, 0.14, TAIL - 0.22, pan);
    const grains = keep(c.createGain());
    for (let s = 0; s < TAIL; s += 0.016) {
      grains.gain.setTargetAtTime(0.12 + Math.random() ** 3 * 0.88, t + 0.08 + s, 0.003);
    }
    grains.connect(sizzle);
    noiseHit(t + 0.08, TAIL, 'bandpass', 4600, 0.7, grains);
  };

  const t0 = c.currentTime + 0.02;
  pop(t0, 0.75, 0);
  POP_TIMES.forEach((s) => pop(t0 + s, rand(0.35, 0.7), rand(-0.45, 0.45)));
  const pans = [-0.4, 0.4, 0];
  SHELL_TIMES.forEach(({ open }, i) => shell(t0 + open, pans[i]));

  const length = SHELL_TIMES[SHELL_TIMES.length - 1].open + TAIL + 0.6;
  setTimeout(() => nodes.forEach((n) => n.disconnect()), length * 1000);
}

/**
 * When everything in a show happens, in seconds after the press. The picture (features/scene/hanabi) reads
 * the same list. `power` is how big the shell is, `glitter` how long it crackles, `pan` where it stands.
 */
export const SHOWS = {
  task: {
    end: 3.1,
    shells: [
      { launch: 0.05, open: 0.68, power: 1, glitter: 1.5, pan: 0 },
      { launch: 0.34, open: 0.94, power: 0.4, glitter: 0.7, pan: -0.45 },
      { launch: 0.5, open: 1.16, power: 0.34, glitter: 0.6, pan: 0.45 },
    ],
  },
  grand: {
    end: 8.6,
    shells: [
      { launch: 0.05, open: 0.7, power: 0.8, glitter: 1, pan: -0.4 },
      { launch: 0.2, open: 0.95, power: 0.8, glitter: 1, pan: 0.4 },
      { launch: 1.05, open: 1.7, power: 0.5, glitter: 0.5, pan: -0.7 },
      { launch: 1.35, open: 2.05, power: 0.55, glitter: 0.7, pan: -0.35 },
      { launch: 1.65, open: 2.4, power: 0.65, glitter: 0.6, pan: 0 },
      { launch: 1.95, open: 2.75, power: 0.55, glitter: 0.7, pan: 0.35 },
      { launch: 2.2, open: 3.05, power: 0.75, glitter: 0.8, pan: 0.65 },
      { launch: 3.45, open: 4.3, power: 1, glitter: 3.6, pan: 0 },
      { launch: 3.7, open: 4.7, power: 0.85, glitter: 3.3, pan: -0.6 },
      { launch: 3.85, open: 5.05, power: 0.85, glitter: 3, pan: 0.6 },
    ],
  },
};
