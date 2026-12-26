import { useEffect, useRef } from 'react';
import { TAU, clamp, ease, paintPetal, rand, rgba } from './paint.js';

/**
 * The celebration for a finished habit: cherry petals and a few specks of gold lift from the
 * button, turn in the air and drift down, with one soft ring of light.
 *
 * As in Firecrackers.jsx nothing is simulated step by step: every petal's place is a formula of
 * its age, so the burst looks the same at any frame rate.
 */

const PETALS = 40;
const SPECKS = 9;
const SECONDS = 2.05;
const RING_SECONDS = 0.95;
const GLOW_SECONDS = 0.7;
const MAX_BURSTS = 6;
const SPRITE = 52; // pixels; the largest petal on a 2x screen
const PINK = [255, 176, 196];
const GOLD = [232, 188, 98];

let sprites = null;
const getSprites = () => {
  if (!sprites) {
    sprites = [
      paintPetal(SPRITE, ['#e08aa0', '#f4b4c2', '#fcdde3']),
      paintPetal(SPRITE, ['#e8a6b4', '#f9ced6', '#fff1f2']),
      paintPetal(SPRITE, ['#cf6d8a', '#ec98ae', '#f8c5d0']),
    ];
  }
  return sprites;
};

/** How far a speed of 1 carries in `t` seconds when the air slows it down. */
const reach = (t, drag) => (1 - Math.exp(-drag * t)) / drag;

function createBurst(x, y, density) {
  const petals = Array.from({ length: Math.round(PETALS * density) }, (_, i) => {
    const angle = -Math.PI / 2 + rand(-1.25, 1.25);
    const push = rand(220, 900) * (0.75 + 0.25 * Math.cos(angle + Math.PI / 2));
    return {
      sprite: i % 3,
      wait: rand(0, 0.16),
      life: rand(1.45, 1.85),
      vx: Math.cos(angle) * push,
      vy: Math.sin(angle) * push,
      fall: rand(48, 104), // pixels per second once it only sinks
      sway: rand(7, 20),
      pace: rand(2.6, 4.4),
      size: rand(10, 17) * (i % 7 === 0 ? 1.3 : 1),
      spin: rand(-1.9, 1.9),
      flip: rand(2.8, 5.4),
      seed: rand(0, TAU),
    };
  });
  const specks = Array.from({ length: Math.round(SPECKS * density) }, () => {
    const angle = -Math.PI / 2 + rand(-1.5, 1.5);
    const push = rand(280, 760);
    return { wait: rand(0, 0.1), life: rand(0.9, 1.5), vx: Math.cos(angle) * push, vy: Math.sin(angle) * push, size: rand(1.1, 2), seed: rand(0, TAU) };
  });

  return (g, t) => {
    const k = t / RING_SECONDS;
    if (k < 1) {
      const r = 14 + 74 * (1 - (1 - k) ** 2.4);
      const a = Math.min(1, k * 8) * (1 - k) ** 1.5;
      const band = g.createRadialGradient(x, y, r * 0.5, x, y, r * 1.2);
      band.addColorStop(0, rgba(PINK, 0));
      band.addColorStop(0.68, rgba(PINK, a * 0.42));
      band.addColorStop(1, rgba(PINK, 0));
      g.fillStyle = band;
      g.beginPath();
      g.arc(x, y, r * 1.2, 0, TAU);
      g.fill();
      g.strokeStyle = `rgba(255, 250, 244, ${a * 0.85})`;
      g.lineWidth = 0.8 + 1.2 * (1 - k);
      g.beginPath();
      g.arc(x, y, r * 0.98, 0, TAU);
      g.stroke();
    }

    for (const s of specks) {
      const age = t - s.wait;
      if (age <= 0 || age >= s.life) continue;
      const u = age / s.life;
      const r = reach(age, 3.2);
      const twinkle = 0.6 + 0.4 * Math.sin(t * 13 + s.seed);
      const px = x + s.vx * r;
      const py = y + s.vy * r + 34 * age * age;
      const a = Math.min(1, age * 12) * (1 - u) * twinkle;
      g.fillStyle = rgba(GOLD, a * 0.3);
      g.beginPath();
      g.arc(px, py, s.size * 2.6, 0, TAU);
      g.fill();
      g.fillStyle = rgba(GOLD, a);
      g.beginPath();
      g.arc(px, py, s.size, 0, TAU);
      g.fill();
    }

    for (const p of petals) {
      const age = t - p.wait;
      if (age <= 0 || age >= p.life) continue;
      const u = age / p.life;
      const r = reach(age, 3.4);
      const sink = p.fall * (age - reach(age, 2.2)); // the air takes over from the lift
      const loose = Math.min(1, age * 1.6);
      const px = x + p.vx * r + Math.sin(age * p.pace + p.seed) * p.sway * loose;
      const py = y + p.vy * r + sink * 1.5 + Math.cos(age * p.pace * 2 + p.seed) * p.sway * 0.18 * loose;
      const turned = Math.cos(age * p.flip + p.seed); // a petal turning over shows its narrow side
      const size = p.size * (0.5 + 0.5 * Math.min(1, age * 7));
      g.save();
      g.globalAlpha = Math.min(1, age * 14) * (1 - ease(clamp((u - 0.62) / 0.38, 0, 1)));
      g.translate(px, py);
      g.rotate(p.seed + age * p.spin + Math.sin(age * p.pace + p.seed) * 0.35);
      g.scale(1, Math.sign(turned || 1) * (0.22 + 0.78 * Math.abs(turned)));
      g.drawImage(getSprites()[p.sprite], -size * 0.6, -size * 0.6, size * 1.2, size * 1.2);
      g.restore();
    }
  };
}

/** For people who prefer less motion: one still, soft glow that fades away. */
function createGlow(x, y) {
  return (g, t) => {
    const a = Math.min(1, t / 0.08) * (1 - ease(clamp((t / GLOW_SECONDS - 0.12) / 0.88, 0, 1))) * 0.55;
    const light = g.createRadialGradient(x, y, 0, x, y, 58);
    light.addColorStop(0, rgba(PINK, a));
    light.addColorStop(0.5, rgba(PINK, a * 0.5));
    light.addColorStop(1, rgba(PINK, 0));
    g.fillStyle = light;
    g.fillRect(x - 58, y - 58, 116, 116);
  };
}

// Bursts already shown, so remounting with an old burst still in state does not replay it.
const shown = new WeakSet();

function createEngine() {
  const seen = new Set();
  let bursts = [];
  let canvas = null;
  let g = null;
  let frame = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const wipe = () => g.clearRect(0, 0, canvas.clientWidth + 1, canvas.clientHeight + 1);

  const tick = () => {
    const now = performance.now() / 1000;
    wipe();
    bursts = bursts.filter((b) => now - b.start < b.seconds);
    bursts.forEach((b) => b.draw(g, Math.max(0, now - b.start)));
    frame = bursts.length ? requestAnimationFrame(tick) : 0;
  };

  const run = () => {
    if (!frame && canvas && bursts.length) frame = requestAnimationFrame(tick);
  };

  return {
    /** Bursts survive stop/start, so StrictMode's trial unmount cannot lose one. */
    start(el) {
      canvas = el;
      g = el.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
      run();
    },
    stop() {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(frame);
      frame = 0;
      wipe();
      canvas = null;
    },
    add(burst) {
      if (seen.has(burst.id) || shown.has(burst)) return;
      seen.add(burst.id);
      shown.add(burst);
      resize();
      const start = performance.now() / 1000;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        bursts.push({ start, seconds: GLOW_SECONDS, draw: createGlow(burst.x, burst.y) });
      } else {
        // several at once get thinner, so quick ticking never floods the page
        const density = 1 / (1 + bursts.length * 0.35);
        bursts = bursts.slice(1 - MAX_BURSTS);
        bursts.push({ start, seconds: SECONDS, draw: createBurst(burst.x, burst.y, density) });
      }
      run();
    },
  };
}

const canvasStyle = {
  position: 'fixed',
  inset: 0,
  width: '100%',
  height: '100%',
  zIndex: 40,
  pointerEvents: 'none',
};

/** `burst` is null or { id, x, y } in viewport pixels; each new id sets off one burst. */
export default function PetalBurst({ burst }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  if (!engineRef.current) engineRef.current = createEngine();

  useEffect(() => {
    const engine = engineRef.current;
    engine.start(canvasRef.current);
    return () => engine.stop();
  }, []);

  useEffect(() => {
    if (burst) engineRef.current.add(burst);
  }, [burst]);

  return <canvas ref={canvasRef} aria-hidden="true" style={canvasStyle} />;
}
