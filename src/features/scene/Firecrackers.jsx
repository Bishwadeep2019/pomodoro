import { useEffect, useRef } from 'react';
import { POP_TIMES, SHELL_TIMES } from '../../lib/crackers.js';

/**
 * The celebration for a finished task: a pop of sparks and red paper at the button, a string of
 * firecrackers, then three chrysanthemum shells.
 *
 * Nothing is simulated step by step. Every particle's position is a formula of its age (drag and
 * gravity solved exactly), so trails are drawn by asking where it was a moment ago, the canvas is
 * wiped every frame, and the show keeps time with the sound at any frame rate.
 */

const RED = [226, 73, 47];
const GOLD = [217, 178, 106];
const WHITE = [255, 243, 220];
const PINK = [243, 184, 194];
const TEAL = [111, 195, 192];

const MAX_PARTICLES = 1500;
const FULL_SHOW = 760; // roughly what one celebration uses at full density
const GLOW_SECONDS = 0.7;
const TAU = Math.PI * 2;

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rgba = ([r, g, b], a) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const times = (n, make) => Array.from({ length: Math.round(n) }, (_, i) => make(i));

/** 1 until `from`, then easing down to 0 at 1. */
const fadeAfter = (u, from) => {
  if (u <= from) return 1;
  const k = clamp((1 - u) / (1 - from), 0, 1);
  return k * k * (3 - 2 * k);
};

/** Colour along a list of stops, u from 0 to 1. */
function mix(stops, u) {
  const p = clamp(u, 0, 1) * (stops.length - 1);
  const i = Math.min(Math.floor(p), stops.length - 2);
  const k = p - i;
  return stops[i].map((v, j) => v + (stops[i + 1][j] - v) * k);
}

/** How far drag lets a speed of 1 travel in `t` seconds. */
const reach = (t, drag) => (1 - Math.exp(-drag * t)) / drag;
/** How far gravity has pulled in `t` seconds, given the terminal falling speed. */
const drop = (t, drag, terminal) => terminal * (t - reach(t, drag));

function glow(g, x, y, radius, color, alpha) {
  if (alpha <= 0 || radius <= 0) return;
  const grad = g.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, rgba(color, alpha));
  grad.addColorStop(0.35, rgba(color, alpha * 0.4));
  grad.addColorStop(1, rgba(color, 0));
  g.fillStyle = grad;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/*
 * A show is a list of items: { n, from, to, paper?, draw(g, t) }. `n` counts particles against the
 * cap, `from` and `to` are seconds since the button press, `paper` items are drawn opaque and
 * underneath, all others add light.
 */

function sparks(x, y, at, count, speed, life) {
  const drag = 4.2;
  const list = times(count, () => {
    const a = rand(0, TAU);
    const v = rand(0.25, 1) * speed;
    return {
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - speed * 0.18,
      life: rand(0.55, 1) * life,
      width: rand(1, 2),
      color: pick([GOLD, GOLD, WHITE, RED]),
    };
  });
  return {
    n: list.length,
    from: at,
    to: at + life,
    draw(g, t) {
      const age = t - at;
      list.forEach((p) => {
        if (age >= p.life) return;
        const u = age / p.life;
        const color = mix([WHITE, p.color, p.color], u);
        const alpha = fadeAfter(u, 0.35);
        g.lineWidth = p.width;
        for (let i = 0; i < 3; i++) {
          const a = age - i * 0.022;
          if (a <= 0) break;
          const b = Math.max(0, a - 0.022);
          const ra = reach(a, drag);
          const rb = reach(b, drag);
          g.strokeStyle = rgba(color, alpha * (1 - i * 0.32));
          g.beginPath();
          g.moveTo(x + p.vx * ra, y + p.vy * ra + drop(a, drag, 130));
          g.lineTo(x + p.vx * rb, y + p.vy * rb + drop(b, drag, 130));
          g.stroke();
        }
      });
    },
  };
}

function scraps(x, y, at, count, speed) {
  const drag = 3.4;
  const list = times(count, () => {
    const a = rand(-Math.PI, 0) + rand(-0.3, 0.3);
    const v = rand(0.3, 1) * speed;
    return {
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      w: rand(3, 6.5),
      h: rand(2.5, 4.5),
      life: rand(0.9, 1.5),
      fall: rand(70, 135),
      sway: rand(3, 10),
      turn: rand(-5, 5),
      flip: rand(7, 14),
      phase: rand(0, TAU),
      color: rgba(pick([RED, RED, RED, [178, 48, 30], GOLD, PINK]), 1),
    };
  });
  return {
    n: list.length,
    from: at,
    to: at + 1.5,
    paper: true,
    draw(g, t) {
      const age = t - at;
      const r = reach(age, drag);
      list.forEach((p) => {
        if (age >= p.life) return;
        g.save();
        g.globalAlpha = 0.95 * fadeAfter(age / p.life, 0.6);
        g.translate(
          x + p.vx * r + Math.sin(age * 5 + p.phase) * p.sway * Math.min(1, age * 2),
          y + p.vy * r + drop(age, drag, p.fall)
        );
        g.rotate(p.phase + age * p.turn);
        g.scale(1, Math.cos(age * p.flip + p.phase)); // tumbling paper
        g.fillStyle = p.color;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      });
    },
  };
}

function flash(x, y, at, radius, life, strength) {
  return {
    n: 1,
    from: at,
    to: at + life,
    draw(g, t) {
      const u = (t - at) / life;
      const a = strength * (1 - u) ** 2;
      glow(g, x, y, radius * (0.7 + 0.3 * u), GOLD, a * 0.7);
      glow(g, x, y, radius * 0.4, WHITE, a);
    },
  };
}

/** The firecrackers still hanging on their string; each one goes when its time comes. */
function crackerString(spots) {
  const last = POP_TIMES[POP_TIMES.length - 1];
  return {
    n: spots.length,
    from: 0,
    to: last,
    paper: true,
    draw(g, t) {
      const left = spots.filter((_, i) => t < POP_TIMES[i]);
      const appear = Math.min(1, t / 0.08);
      g.globalAlpha = appear * 0.8;
      g.strokeStyle = rgba(GOLD, 1);
      g.lineWidth = 1;
      g.beginPath();
      left.forEach((s, i) => (i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y)));
      g.stroke();
      g.globalAlpha = appear;
      left.forEach((s) => {
        g.save();
        g.translate(s.x, s.y);
        g.rotate(s.tilt);
        g.fillStyle = rgba(RED, 1);
        g.fillRect(-2.5, 0, 5, 12);
        g.fillStyle = rgba(GOLD, 1);
        g.fillRect(-2.5, 1.5, 5, 1.5);
        g.fillRect(-2.5, 9, 5, 1.5);
        g.restore();
      });
      g.globalAlpha = 1;
    },
  };
}

function rocket(x0, y0, x1, y1, launch, open, density) {
  const span = open - launch;
  const at = (s) => {
    const u = clamp(s / span, 0, 1);
    const p = 1 - (1 - u) ** 2;
    return [x0 + (x1 - x0) * p + Math.sin(u * 9) * 3 * (1 - u), y0 + (y1 - y0) * p];
  };
  const embers = times(18 * density, () => {
    const born = rand(0, span * 0.85);
    const [x, y] = at(born);
    return { x, y, born, vx: rand(-22, 22), life: rand(0.2, 0.45) };
  });
  return {
    n: 1 + embers.length,
    from: launch,
    to: open + 0.35,
    draw(g, t) {
      const age = t - launch;
      if (age < span) {
        const dim = fadeAfter(age / span, 0.7) * 0.85 + 0.15;
        const step = 0.02;
        for (let i = 0; i < 9 && age - i * step > 0; i++) {
          const k = 1 - i / 9;
          const [ax, ay] = at(age - i * step);
          const [bx, by] = at(age - (i + 1) * step);
          g.strokeStyle = rgba(mix([GOLD, WHITE], k), 0.8 * k * k * dim);
          g.lineWidth = 0.8 + 1.6 * k;
          g.beginPath();
          g.moveTo(ax, ay);
          g.lineTo(bx, by);
          g.stroke();
        }
        const [hx, hy] = at(age);
        glow(g, hx, hy, 9, WHITE, 0.7 * dim);
      }
      embers.forEach((e) => {
        const a = age - e.born;
        if (a <= 0 || a >= e.life) return;
        g.fillStyle = rgba(GOLD, 0.7 * (1 - a / e.life));
        g.fillRect(e.x + e.vx * a, e.y + 60 * a, 1.6, 1.6);
      });
    },
  };
}

const SHELL_LIFE = 1.32;
const SHELL_DRAG = 3.3;

/** One ring of a chrysanthemum. Its stars share an age, so each trail step is a single stroke. */
function shellRing(x, y, at, radius, count, stops, width) {
  const turn = rand(0, TAU);
  const speed = radius * SHELL_DRAG;
  const fall = radius * 0.28 + 14;
  const stars = times(count, (i) => {
    const a = turn + ((i + rand(-0.12, 0.12)) / Math.round(count)) * TAU;
    const v = speed * rand(0.965, 1.035);
    return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, phase: rand(0, TAU) };
  });
  const STEPS = 11;
  const GAP = 0.04;
  return {
    n: stars.length,
    from: at,
    to: at + SHELL_LIFE,
    draw(g, t) {
      const age = t - at;
      const fade = fadeAfter(age / SHELL_LIFE, 0.5);
      for (let i = STEPS - 1; i >= 0; i--) {
        const a = age - i * GAP;
        if (a <= 0) continue;
        const b = Math.max(0, a - GAP);
        const ra = reach(a, SHELL_DRAG);
        const rb = reach(b, SHELL_DRAG);
        const da = y + drop(a, SHELL_DRAG, fall);
        const db = y + drop(b, SHELL_DRAG, fall);
        const k = 1 - i / STEPS;
        // The trail keeps the colour the star had when it passed, so the tips turn first.
        g.strokeStyle = rgba(mix(stops, (a / SHELL_LIFE) * 1.5), fade * 0.9 * k ** 1.4);
        g.lineWidth = width * (0.45 + 0.55 * k);
        g.beginPath();
        stars.forEach((s) => {
          g.moveTo(x + s.vx * ra, da + s.vy * ra);
          g.lineTo(x + s.vx * rb, db + s.vy * rb);
        });
        g.stroke();
      }
      const r = reach(age, SHELL_DRAG);
      const dy = y + drop(age, SHELL_DRAG, fall);
      const tip = mix([...stops, WHITE], age / SHELL_LIFE);
      stars.forEach((s) => {
        const twinkle = 0.7 + 0.3 * Math.sin(t * 22 + s.phase);
        g.fillStyle = rgba(tip, fade * twinkle);
        g.beginPath();
        g.arc(x + s.vx * r, dy + s.vy * r, width * 0.85, 0, TAU);
        g.fill();
      });
    },
  };
}

/** Embers shed along the way, hanging and sinking after the stars have gone by. */
function glitter(x, y, at, radius, count) {
  const list = times(count, () => {
    const a = rand(0, TAU);
    const born = rand(0.12, 0.8);
    const r = reach(born, SHELL_DRAG) * radius * SHELL_DRAG * pick([1, 1, 0.68]);
    return {
      x: x + Math.cos(a) * r,
      y: y + Math.sin(a) * r + drop(born, SHELL_DRAG, radius * 0.28),
      born,
      life: rand(0.3, 0.55),
      size: rand(1.1, 2.2),
      phase: rand(0, TAU),
      color: pick([GOLD, GOLD, WHITE]),
    };
  });
  return {
    n: list.length,
    from: at,
    to: at + 1.35,
    draw(g, t) {
      list.forEach((p) => {
        const a = t - at - p.born;
        if (a <= 0 || a >= p.life) return;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 28 + p.phase);
        g.fillStyle = rgba(p.color, (1 - a / p.life) * twinkle);
        g.fillRect(p.x, p.y + 60 * a, p.size, p.size);
      });
    },
  };
}

// Colours of each shell's rings from the outside in, each listed from first light to last.
const SHELL_COLORS = [
  [[WHITE, GOLD, RED], [WHITE, PINK, PINK], [GOLD, TEAL, TEAL]],
  [[WHITE, PINK, RED], [GOLD, GOLD, WHITE], [WHITE, RED, RED]],
  [[WHITE, GOLD, GOLD, RED], [WHITE, TEAL, PINK], [WHITE, RED, GOLD]],
];

function createShow(x, y, w, h, density) {
  const items = [
    flash(x, y, 0, 70, 0.22, 0.8),
    sparks(x, y, 0, 44 * density, 620, 0.75),
    scraps(x, y, 0, 30 * density, 560),
  ];

  // The string hangs from the button towards the middle of the page, so it stays in view.
  const dir = x < w / 2 ? 1 : -1;
  const spots = POP_TIMES.map((_, i) => {
    const u = i / (POP_TIMES.length - 1);
    return {
      x: clamp(x + dir * (14 + u * 150), 10, w - 10),
      y: clamp(y + 10 + Math.sin(u * Math.PI) * 26, 10, h - 16),
      tilt: (i % 2 ? 0.45 : -0.45) + rand(-0.15, 0.15),
    };
  });
  items.push(crackerString(spots));
  POP_TIMES.forEach((at, i) => {
    const s = spots[i];
    items.push(
      flash(s.x, s.y + 6, at, rand(20, 32), 0.11, 0.85),
      sparks(s.x, s.y + 6, at, 7 * density, 300, 0.38),
      scraps(s.x, s.y + 6, at, 3 * density, 300)
    );
  });

  const base = clamp(Math.min(w, h) * 0.24, 80, 210);
  const plan = [
    { px: rand(0.2, 0.27), py: rand(0.3, 0.36), size: 0.88 },
    { px: rand(0.73, 0.8), py: rand(0.26, 0.32), size: 0.95 },
    { px: rand(0.46, 0.54), py: rand(0.27, 0.32), size: 1.15 },
  ];
  SHELL_TIMES.forEach(({ launch, open }, i) => {
    const { px, py, size } = plan[i];
    const cx = w * px;
    const cy = h * py;
    const R = base * size;
    const [outer, middle, inner] = SHELL_COLORS[i];
    items.push(
      rocket(cx + rand(-50, 50), h + 8, cx, cy, launch, open, density),
      flash(cx, cy, open, R * 0.45, 0.2, 0.6),
      shellRing(cx, cy, open, R, 44 * density, outer, 2),
      shellRing(cx, cy, open, R * 0.68, 32 * density, middle, 1.8),
      shellRing(cx, cy, open, R * 0.36, 18 * density, inner, 1.6),
      glitter(cx, cy, open, R, 60 * density)
    );
  });
  return items;
}

/** For people who prefer less motion: one still ring of gold light that fades away. */
function createGlow(x, y) {
  return [
    {
      n: 1,
      from: 0,
      to: GLOW_SECONDS,
      draw(g, t) {
        const a = Math.min(1, t / 0.08) * fadeAfter(t / GLOW_SECONDS, 0.12) * 0.6;
        const grad = g.createRadialGradient(x, y, 18, x, y, 62);
        grad.addColorStop(0, rgba(GOLD, 0));
        grad.addColorStop(0.45, rgba(GOLD, a));
        grad.addColorStop(1, rgba(GOLD, 0));
        g.fillStyle = grad;
        g.fillRect(x - 62, y - 62, 124, 124);
      },
    },
  ];
}

// Bursts already shown, so remounting with an old burst still in state does not replay it.
const shown = new WeakSet();

function createEngine() {
  const seen = new Set();
  let shows = [];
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
    shows.forEach((s) => {
      s.items = s.items.filter((item) => now - s.start < item.to);
    });
    shows = shows.filter((s) => s.items.length);
    [true, false].forEach((paper) => {
      g.globalCompositeOperation = paper ? 'source-over' : 'lighter';
      shows.forEach((s) => {
        const t = now - s.start;
        s.items.forEach((item) => {
          if (!!item.paper === paper && t >= item.from) item.draw(g, t);
        });
      });
    });
    g.globalCompositeOperation = 'source-over';
    frame = shows.length ? requestAnimationFrame(tick) : 0;
  };

  const run = () => {
    if (!frame && canvas && shows.length) frame = requestAnimationFrame(tick);
  };

  return {
    /** Shows survive stop/start, so StrictMode's trial unmount cannot lose one. */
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
        shows.push({ start, items: createGlow(burst.x, burst.y) });
      } else {
        // Overlapping celebrations share the cap: each takes at most 60% of what is free.
        let used = 0;
        shows.forEach((s) => s.items.forEach((item) => (used += item.n)));
        const density = Math.min(1, (Math.max(0, MAX_PARTICLES - used) * 0.6) / FULL_SHOW);
        const items = createShow(
          burst.x,
          burst.y,
          canvas.clientWidth,
          canvas.clientHeight,
          density
        ).filter((item) => (used += item.n) <= MAX_PARTICLES);
        shows.push({ start, items });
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

/** `burst` is null or { id, x, y } in viewport pixels; each new id sets off one celebration. */
export default function Firecrackers({ burst }) {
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
