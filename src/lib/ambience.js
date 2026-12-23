import { getCtx } from './audio.js';

/**
 * Background sounds, synthesised with WebAudio (no files, nothing to license).
 * One sound plays at a time; switching crossfades.
 */
export const SOUND_OPTIONS = [
  { id: 'off', label: 'Off' },
  { id: 'rain', label: 'Rain' },
  { id: 'sea', label: 'Sea waves' },
  { id: 'wind', label: 'Wind' },
  { id: 'lofi', label: 'Lofi beats' },
  { id: 'brown', label: 'Brown noise' },
  { id: 'youtube', label: 'YouTube link' },
];

let bus = null; // volume bus shared by every sound
let current = null; // { kind, out, stop }
let volume = 0.6;

function getBus(c) {
  if (!bus) {
    bus = c.createGain();
    bus.gain.value = volume;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    bus.connect(comp).connect(c.destination);
  }
  return bus;
}

export function setAmbienceVolume(v) {
  volume = v;
  const c = getCtx();
  if (bus && c) bus.gain.setTargetAtTime(v, c.currentTime, 0.08);
}

export function playAmbience(kind) {
  const c = getCtx();
  if (!c || !BUILDERS[kind]) {
    stopAmbience();
    return;
  }
  if (current?.kind === kind) return;
  stopAmbience();
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, c.currentTime);
  out.gain.exponentialRampToValueAtTime(1, c.currentTime + 2.5);
  out.connect(getBus(c));
  current = { kind, out, stop: BUILDERS[kind](c, out) };
}

export function stopAmbience() {
  const c = getCtx();
  if (!current || !c) return;
  const { out, stop } = current;
  current = null;
  const t = c.currentTime;
  out.gain.cancelScheduledValues(t);
  out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), t);
  out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  setTimeout(() => {
    stop();
    out.disconnect();
  }, 1300);
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
const cache = {};

/** Loopable noise buffer: white, pink (Paul Kellet) or brown (drift removed at loop point). */
function noise(c, type, seconds = 6) {
  const key = `${type}-${seconds}`;
  if (cache[key]) return cache[key];
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < len; i += 1) {
    const w = Math.random() * 2 - 1;
    if (type === 'white') d[i] = w * 0.5;
    else if (type === 'pink') {
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    } else {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
  }
  if (type === 'brown') {
    const drift = d[len - 1] - d[0];
    for (let i = 0; i < len; i += 1) d[i] -= (drift * i) / (len - 1);
  }
  cache[key] = buf;
  return buf;
}

function loop(c, buf) {
  const s = c.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  s.loopStart = 0;
  // start at a random point so layers never line up
  s.start(0, Math.random() * buf.duration);
  return s;
}

function filter(c, type, freq, q = 0.7) {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function gain(c, v) {
  const g = c.createGain();
  g.gain.value = v;
  return g;
}

const rand = (a, b) => a + Math.random() * (b - a);
const midi = (m) => 440 * 2 ** ((m - 69) / 12);

// ---------------------------------------------------------------------------
// sounds
// ---------------------------------------------------------------------------
const BUILDERS = {
  rain(c, out) {
    const hiss = loop(c, noise(c, 'pink'));
    hiss.connect(filter(c, 'highpass', 450)).connect(filter(c, 'lowpass', 7500)).connect(gain(c, 0.55)).connect(out);

    const rumble = loop(c, noise(c, 'brown', 8));
    rumble.connect(filter(c, 'lowpass', 260)).connect(gain(c, 0.45)).connect(out);

    // individual drops: tiny filtered noise ticks on leaves/roof
    const dropBus = gain(c, 0.6);
    dropBus.connect(out);
    const tick = noise(c, 'white', 0.05);
    const timer = setInterval(() => {
      const now = c.currentTime;
      for (let i = 0; i < 7; i += 1) {
        const t = now + 0.05 + Math.random() * 0.1;
        const s = c.createBufferSource();
        s.buffer = tick;
        const bp = filter(c, 'bandpass', rand(1400, 6500), rand(3, 9));
        const g = c.createGain();
        const level = 0.04 + Math.random() ** 3 * 0.6;
        g.gain.setValueAtTime(level, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + rand(0.015, 0.06));
        s.connect(bp).connect(g).connect(dropBus);
        s.start(t);
        s.stop(t + 0.08);
      }
    }, 100);

    return () => {
      clearInterval(timer);
      hiss.stop();
      rumble.stop();
    };
  },

  sea(c, out) {
    const body = loop(c, noise(c, 'brown', 8));
    const lp = filter(c, 'lowpass', 400);
    const swell = gain(c, 0.15);
    body.connect(lp).connect(swell).connect(out);

    const foamSrc = loop(c, noise(c, 'pink'));
    const foam = gain(c, 0.0001);
    foamSrc.connect(filter(c, 'highpass', 1200)).connect(filter(c, 'lowpass', 6000)).connect(foam).connect(out);

    let timer;
    const wave = () => {
      const t = c.currentTime;
      const period = rand(6.5, 11);
      const peak = t + period * rand(0.35, 0.45);
      const height = rand(0.65, 1);
      swell.gain.cancelScheduledValues(t);
      swell.gain.setValueAtTime(swell.gain.value, t);
      swell.gain.linearRampToValueAtTime(height, peak);
      swell.gain.linearRampToValueAtTime(0.12, t + period);
      lp.frequency.cancelScheduledValues(t);
      lp.frequency.setValueAtTime(lp.frequency.value, t);
      lp.frequency.exponentialRampToValueAtTime(rand(1100, 1600), peak);
      lp.frequency.exponentialRampToValueAtTime(350, t + period);
      foam.gain.cancelScheduledValues(t);
      foam.gain.setValueAtTime(0.0001, t);
      foam.gain.exponentialRampToValueAtTime(0.0001, peak - 0.2);
      foam.gain.exponentialRampToValueAtTime(0.16 * height, peak + 0.4);
      foam.gain.exponentialRampToValueAtTime(0.0001, peak + rand(2.5, 3.5));
      timer = setTimeout(wave, period * 1000 - 60);
    };
    wave();

    return () => {
      clearTimeout(timer);
      body.stop();
      foamSrc.stop();
    };
  },

  wind(c, out) {
    const air = loop(c, noise(c, 'pink'));
    const bp = filter(c, 'bandpass', 500, 1.1);
    const g = gain(c, 0.5);
    air.connect(bp).connect(g).connect(out);

    const whistleSrc = loop(c, noise(c, 'white'));
    const whistle = filter(c, 'bandpass', 900, 12);
    whistleSrc.connect(whistle).connect(gain(c, 0.05)).connect(out);

    const low = loop(c, noise(c, 'brown', 8));
    low.connect(filter(c, 'lowpass', 180)).connect(gain(c, 0.35)).connect(out);

    let timer;
    const gust = () => {
      const t = c.currentTime;
      const dur = rand(3, 7);
      bp.frequency.setTargetAtTime(rand(250, 1100), t, dur / 3);
      g.gain.setTargetAtTime(rand(0.2, 0.85), t, dur / 3);
      whistle.frequency.setTargetAtTime(rand(600, 1700), t, dur / 2);
      timer = setTimeout(gust, dur * 1000);
    };
    gust();

    return () => {
      clearTimeout(timer);
      air.stop();
      whistleSrc.stop();
      low.stop();
    };
  },

  brown(c, out) {
    const src = loop(c, noise(c, 'brown', 8));
    src.connect(filter(c, 'lowpass', 520)).connect(gain(c, 0.7)).connect(out);
    return () => src.stop();
  },

  lofi(c, out) {
    const bpm = 72;
    const beat = 60 / bpm;
    const step = beat / 2; // eighth notes

    const master = filter(c, 'lowpass', 3400);
    master.connect(gain(c, 0.9)).connect(out);

    // tape wobble shared by all keys
    const wob = c.createOscillator();
    wob.frequency.value = 0.45;
    const wobAmt = gain(c, 8);
    wob.connect(wobAmt);
    wob.start();

    // vinyl: soft hiss + sparse crackle
    const vinylLen = c.sampleRate * 5;
    const vinylBuf = c.createBuffer(1, vinylLen, c.sampleRate);
    const vd = vinylBuf.getChannelData(0);
    for (let i = 0; i < vinylLen; i += 1) {
      vd[i] = (Math.random() * 2 - 1) * 0.006;
      if (Math.random() < 0.00035) vd[i] += (Math.random() * 2 - 1) * 0.55;
    }
    const vinyl = loop(c, vinylBuf);
    vinyl.connect(filter(c, 'highpass', 900)).connect(gain(c, 0.5)).connect(out);

    const keysBus = filter(c, 'lowpass', 1900);
    keysBus.connect(master);
    const drumBus = gain(c, 0.85);
    drumBus.connect(master);
    const white = noise(c, 'white', 0.5);

    // Dm9 – G13 – Cmaj9 – Am9 (a classic, mellow ii–V–I–vi)
    const CHORDS = [
      [50, 53, 57, 60, 64],
      [53, 59, 64, 67],
      [48, 52, 55, 59, 62],
      [45, 52, 55, 60, 64],
    ];
    const ROOTS = [38, 43, 36, 45];
    const MELODY = [72, 74, 76, 79, 81, 84];

    const key = (t, note, dur, vel) => {
      const f = midi(note);
      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(vel, t + 0.015);
      env.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.9);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      env.connect(keysBus);
      [
        ['sine', f, 1],
        ['triangle', f * 2, 0.18],
      ].forEach(([type, fr, lvl]) => {
        const o = c.createOscillator();
        o.type = type;
        o.frequency.value = fr;
        wobAmt.connect(o.detune);
        const g = gain(c, lvl);
        o.connect(g).connect(env);
        o.start(t);
        o.stop(t + dur + 0.05);
      });
    };

    const bass = (t, note, dur) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = midi(note);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.32, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + dur + 0.05);
    };

    const kick = (t) => {
      const o = c.createOscillator();
      o.frequency.setValueAtTime(115, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      const g = c.createGain();
      g.gain.setValueAtTime(0.75, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      o.connect(g).connect(drumBus);
      o.start(t);
      o.stop(t + 0.4);
    };

    const snare = (t) => {
      const s = c.createBufferSource();
      s.buffer = white;
      const g = c.createGain();
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      s.connect(filter(c, 'bandpass', 1700, 0.8)).connect(g).connect(drumBus);
      s.start(t);
      s.stop(t + 0.22);
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = 185;
      const og = c.createGain();
      og.gain.setValueAtTime(0.12, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(og).connect(drumBus);
      o.start(t);
      o.stop(t + 0.1);
    };

    const hat = (t, accent) => {
      const s = c.createBufferSource();
      s.buffer = white;
      const g = c.createGain();
      g.gain.setValueAtTime(accent ? 0.09 : 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      s.connect(filter(c, 'highpass', 7000)).connect(g).connect(drumBus);
      s.start(t);
      s.stop(t + 0.06);
    };

    const schedule = (i, t) => {
      const bar = Math.floor(i / 8) % 4;
      const s = i % 8;
      const swung = s % 2 ? t + step * 0.17 : t;
      if (s === 0) {
        CHORDS[bar].forEach((n, k) => key(t + k * 0.018, n, beat * 3.6, 0.075));
        bass(t, ROOTS[bar], beat * 1.6);
      }
      if (s === 5) CHORDS[bar].forEach((n, k) => key(swung + k * 0.012, n, beat * 1.2, 0.035));
      if (s === 4) bass(t, ROOTS[bar] + 7, beat * 1.1);
      if ((s === 3 || s === 7) && Math.random() < 0.28) {
        key(swung, MELODY[Math.floor(Math.random() * MELODY.length)], beat * 2, 0.04);
      }
      if (s === 0 || s === 5 || (s === 3 && Math.random() < 0.3)) kick(swung);
      if (s === 2 || s === 6) snare(t);
      if (Math.random() > 0.08) hat(swung, s % 2 === 0);
    };

    let next = c.currentTime + 0.15;
    let i = 0;
    const timer = setInterval(() => {
      while (next < c.currentTime + 0.3) {
        schedule(i, next);
        next += step;
        i += 1;
      }
    }, 50);

    return () => {
      clearInterval(timer);
      wob.stop();
      vinyl.stop();
    };
  },
};
