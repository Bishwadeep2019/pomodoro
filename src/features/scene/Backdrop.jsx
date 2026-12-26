import { useEffect, useRef } from 'react';
import { gradeSprite, makeCanvas, setKoiCount, shiftKoi, startleKoi, stepKoi } from '../../lib/koi.js';
import { paintMaple } from './branch.js';
import { currentAt, drawRipples, drawStreams, newStream, stepStreams } from './current.js';
import { paintLeaf } from './lotus.js';
import { blendLight } from './moods.js';
import { TAU, clamp, dye, ease, paintGlow, paintPetal, rand, rgba } from './paint.js';
import { drawShoal } from './shoal.js';

/*
 * The water every page floats on. The canvas is see-through and only adds tone, lines and life, so
 * the colour of the water is always exactly the colour of the page.
 */

const MAX_DPR = 2;
const FADE = 1.2; // seconds from one light to the next
const LONG = 1.7; // the current lines here are longer and calmer than in the banner
const KINDS = [0, 1, 3, 7, 2, 10, 9, 4, 6]; // vivid ones first, so they stand out on pale water; platinum last
const NAV_WIDE = 1200; // from here on the side bar with its words lies on the water
const NAV = 236;

/*
 * wash: soft pools of tone: [x, y, radius, r, g, b, strength], places as shares of the window.
 * Tones are explained in moods.js. `leaf` 1 lets maple leaves drift instead of petals.
 */
const base = {
  pace: 0.75, ring: 0.55, shadowSoft: 1, leaf: 0, halo: 0, glintLight: 0,
  glint: [255, 200, 120], padShade: 0.42, petalTone: [1, 1, 1, 255, 255, 255, 0],
};
const LIGHTS = {
  dawn: {
    ...base,
    wash: [[0.95, 0.9, 0.62, 128, 160, 112, 0.26], [0.1, 0.62, 0.4, 142, 170, 124, 0.15], [0.62, 0.02, 0.5, 255, 250, 232, 0.5], [0.4, 0.95, 0.35, 255, 246, 226, 0.2]],
    stream: [88, 122, 84], streamLight: 1.5, ringLight: [86, 118, 84], ringDark: [255, 255, 246],
    shadow: [52, 76, 48], shadowDark: 0.46,
    koiTone: [1, 0.98, 0.93, 255, 238, 214, 0.05], leafTone: [0.86, 0.9, 0.78, 226, 236, 208, 0.36],
  },
  day: {
    ...base,
    wash: [[0.96, 0.92, 0.62, 196, 142, 92, 0.2], [0.08, 0.6, 0.42, 204, 156, 108, 0.12], [0.6, 0.02, 0.5, 255, 251, 240, 0.55], [0.42, 0.96, 0.35, 255, 248, 236, 0.25]],
    stream: [150, 100, 60], streamLight: 1.4, ringLight: [150, 104, 66], ringDark: [255, 253, 246],
    shadow: [104, 66, 36], shadowDark: 0.44,
    koiTone: [1, 0.98, 0.94, 255, 244, 226, 0.04], leafTone: [0.9, 0.86, 0.72, 240, 228, 200, 0.4],
  },
  dusk: {
    ...base,
    leaf: 1,
    wash: [[0.95, 0.9, 0.62, 198, 104, 104, 0.2], [0.1, 0.62, 0.42, 208, 130, 126, 0.13], [0.62, 0.02, 0.5, 255, 236, 222, 0.5], [0.42, 0.96, 0.35, 255, 226, 206, 0.24]],
    stream: [146, 70, 74], streamLight: 1.4, ringLight: [150, 74, 78], ringDark: [255, 246, 242],
    shadow: [98, 42, 46], shadowDark: 0.44,
    koiTone: [1, 0.94, 0.9, 255, 214, 190, 0.07], leafTone: [0.84, 0.74, 0.68, 244, 212, 200, 0.38],
  },
  night: {
    ...base,
    wash: [[0.92, 0.86, 0.6, 255, 190, 110, 0.05], [0.08, 0.3, 0.4, 255, 210, 150, 0.022], [0.55, 0.02, 0.5, 255, 214, 160, 0.03], [0.4, 0.96, 0.4, 0, 0, 0, 0.4]],
    stream: [232, 206, 164], streamLight: 0.75, ringLight: [255, 226, 180], ringDark: [0, 0, 0],
    shadow: [0, 0, 0], shadowDark: 1.3, halo: 0.2, glintLight: 0.55, padShade: 0.9,
    koiTone: [1, 0.95, 0.87, 255, 206, 140, 0.05], leafTone: [0.34, 0.36, 0.29, 255, 190, 110, 0.04], petalTone: [0.94, 0.86, 0.82, 255, 206, 150, 0.05],
  },
  work: {
    ...base,
    pace: 0.85,
    wash: [[0.92, 0.9, 0.6, 255, 118, 40, 0.1], [0.08, 0.3, 0.4, 255, 130, 60, 0.035], [0.55, 0.02, 0.5, 255, 150, 80, 0.04], [0.4, 0.96, 0.4, 6, 3, 2, 0.35]],
    stream: [255, 156, 88], streamLight: 0.62, ringLight: [255, 190, 136], ringDark: [6, 3, 2],
    shadow: [4, 1, 0], shadowDark: 1.2, halo: 0.17, glint: [255, 140, 60], glintLight: 0.6, padShade: 0.9,
    koiTone: [1, 0.88, 0.76, 255, 150, 76, 0.06], leafTone: [0.42, 0.36, 0.27, 255, 140, 60, 0.05], petalTone: [0.96, 0.8, 0.72, 255, 150, 90, 0.08],
  },
  rest: {
    ...base,
    pace: 0.5,
    wash: [[0.92, 0.88, 0.6, 250, 226, 184, 0.06], [0.08, 0.3, 0.4, 250, 232, 200, 0.028], [0.55, 0.02, 0.5, 250, 234, 206, 0.04], [0.4, 0.96, 0.4, 4, 4, 3, 0.35]],
    stream: [244, 226, 194], streamLight: 0.5, ringLight: [250, 236, 212], ringDark: [4, 4, 3],
    shadow: [2, 2, 1], shadowDark: 1.2, halo: 0.14, glint: [250, 226, 184], glintLight: 0.4, padShade: 0.9,
    koiTone: [0.98, 0.94, 0.87, 250, 232, 204, 0.04], leafTone: [0.42, 0.42, 0.35, 246, 226, 190, 0.05], petalTone: [0.94, 0.9, 0.86, 250, 232, 204, 0.06],
  },
};
const lightOf = (name) => LIGHTS[name] || LIGHTS.day;

// Leaves half outside the window: [x, y] as shares, a nudge in pixels, radius.
const PADS = [
  [1, 1, -16, -30, 84], [1, 1, -128, 6, 46], [0, 0.6, -14, 0, 54], [1, 0.36, 8, 0, 40],
];

let art = null;
const getArt = () => {
  if (!art) art = { glow: paintGlow(128, 0.12), shade: paintGlow(128, 0.62), petal: paintPetal(18 * MAX_DPR), maple: paintMaple(20, '#c9502c') };
  return art;
};

/** Whether something solid of the page lies over this spot of the window. */
function isCovered(x, y) {
  let el = document.elementFromPoint(x, y);
  while (el && el !== document.body && el !== document.documentElement) {
    const { backgroundColor, backgroundImage } = getComputedStyle(el);
    const alpha = /rgba?\(.*?[,/]\s*([\d.]+)\)$/.exec(backgroundColor);
    const solid = backgroundColor.startsWith('rgb(') && !backgroundColor.includes('/') ? 1 : Number(alpha?.[1] ?? 1);
    if (backgroundImage !== 'none' || (backgroundColor !== 'transparent' && solid > 0.5)) return true;
    el = el.parentElement;
  }
  return false;
}

function createWater(canvas, first) {
  const ctx = canvas.getContext('2d');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sprites = getArt();
  const pond = { width: 0, height: 0, scale: 1, koi: [], kinds: KINDS, tries: 9, likes, push };
  let dpr = 1;
  let goal = lightOf(first);
  let light = goal;
  let fading = null; // { from, wash, age }
  let version = 1;
  let wash = null;
  let dyed = {};
  let pads = [];
  let streams = [];
  let petals = [];
  let ripples = [];
  let time = rand(0, 60);
  let nextRipple = 3;
  let nextLook = 1;
  let turn = 0;
  let frame = 0;
  let last = 0;

  const besideNav = (x) => pond.width >= NAV_WIDE && x < NAV + 14;

  /** Koi look for free water: beside, between and below the cards. */
  function likes(x, y) {
    const open = [-34, 0, 34].filter((d) => !isCovered(clamp(x + d, 0, pond.width - 1), y)).length / 3;
    if (!besideNav(x)) return open;
    return document.elementFromPoint(x, y)?.closest('a, button') ? 0.1 : open; // leave the words alone; the water under them is the best open spot
  }

  /** Turns koi away from the words of the side bar before they swim across them. */
  function push(x, y) {
    if (!besideNav(x) || (y > 370 && y < pond.height - 130)) return null;
    return [1.8, y <= 370 ? 0.5 : -0.5];
  }

  function paintWash({ wash: pools }) {
    const w = Math.ceil(pond.width / 8);
    const h = Math.ceil(pond.height / 8);
    const picture = makeCanvas(w, h);
    const g = picture.getContext('2d');
    for (const [x, y, r, red, green, blue, a] of pools) {
      const reach = r * Math.max(w, h);
      const pool = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, reach);
      [[0, 1], [0.25, 0.72], [0.5, 0.36], [0.75, 0.1], [1, 0]].forEach(([at, k]) => pool.addColorStop(at, rgba([red, green, blue], a * k)));
      g.fillStyle = pool;
      g.fillRect(0, 0, w, h);
    }
    return picture;
  }

  const newPetal = () => ({
    x: rand(0, pond.width), y: rand(0, pond.height), size: rand(11, 17), angle: rand(0, TAU), spin: rand(-0.1, 0.1), ride: rand(0.5, 0.8), seed: rand(0, TAU),
  });

  /** The koi keep swimming where they are; everything else is laid out anew. */
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    const nextDpr = clamp(window.devicePixelRatio || 1, 1, MAX_DPR);
    if (!width || !height || (width === pond.width && height === pond.height && nextDpr === dpr)) return;
    const before = { width: pond.width, height: pond.height };
    dpr = nextDpr;
    pond.width = width;
    pond.height = height;
    pond.scale = clamp(Math.sqrt(width * height) / 1140, 0.66, 1.12);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    wash = paintWash(goal);
    fading = null;
    light = goal;
    version += 1; // the new sprites want their colours
    pads = PADS.map(([u, v, dx, dy, r], i) => {
      const size = r * pond.scale;
      return { x: u * width + dx * pond.scale, y: v * height + dy * pond.scale, r: size, seed: i * 2.3, ...paintLeaf(size, dpr, 211 + i * 97, i * 1.9 + 2.4) };
    });
    streams = Array.from({ length: Math.round(clamp((width * height) / 90000, 5, 18)) }, () => {
      const s = newStream(pond, LONG);
      s.age = rand(0, s.life);
      return s;
    });
    const count = width < 700 ? 6 : width < 1500 ? 8 : 9;
    if (before.width) {
      petals.forEach((p) => {
        p.x *= width / before.width;
        p.y *= height / before.height;
      });
      if (calm.matches) pond.koi.forEach((f) => shiftKoi(f, (f.x * width) / before.width, (f.y * height) / before.height, pond.scale));
      setKoiCount(pond, count, calm.matches);
    } else {
      petals = Array.from({ length: width < 700 ? 5 : 8 }, newPetal);
      setKoiCount(pond, count, true);
    }
  }

  function step(dt) {
    if (fading) {
      fading.age += dt;
      const k = fading.age / FADE;
      light = k >= 1 ? goal : blendLight(fading.from, goal, ease(k));
      version += 1;
      if (k >= 1) fading = null;
    }
    stepKoi(pond, dt);

    // from time to time each koi notices whether it is under a card, and if so looks for open water
    nextLook -= dt;
    if (nextLook <= 0 && pond.koi.length) {
      nextLook = 0.12;
      const f = pond.koi[turn % pond.koi.length];
      const inside = f.cx[16] > 0 && f.cy[16] > 0 && f.cx[16] < pond.width && f.cy[16] < pond.height;
      f.hidden = inside && isCovered(f.cx[16], f.cy[16]);
      if (f.hidden && !f.leaving) f.targetLeft = Math.min(f.targetLeft, 6);
    }

    nextRipple -= dt;
    if (nextRipple <= 0) {
      nextRipple = rand(3, 7);
      const f = pond.koi[Math.floor(Math.random() * pond.koi.length)];
      ripples.push({ x: f ? f.x : 0, y: f ? f.y : 0, strength: rand(0.25, 0.5), age: 0, life: rand(2.8, 3.4) });
    }
    ripples.forEach((r) => (r.age += dt));
    ripples = ripples.filter((r) => r.age < r.life).slice(-10);

    const flow = dt * light.pace;
    time += flow;
    stepStreams(streams, pond, time, flow, LONG);
    for (const p of petals) {
      const [vx, vy] = currentAt(p.x, p.y, time, pond.scale);
      p.x += vx * p.ride * flow;
      p.y += vy * p.ride * flow;
      p.angle += (p.spin + Math.sin(time * 0.5 + p.seed) * 0.1) * flow;
      if (p.x > pond.width + 20) {
        p.x = -20;
        p.y = rand(-0.05, 0.95) * pond.height;
      }
      if (p.y > pond.height + 20) p.y = -20;
    }
  }

  function dyeSprites() {
    if (dyed.version === version) return;
    dyed = {
      version,
      glint: dye(sprites.glow, light.glint, dyed.glint),
      shade: dye(sprites.shade, light.shadow, dyed.shade),
      petal: gradeSprite(sprites.petal, light.petalTone, dyed.petal),
      maple: gradeSprite(sprites.maple, light.petalTone, dyed.maple),
    };
    pads.forEach((p) => (p.canvas = gradeSprite(p.raw, light.leafTone, p.canvas)));
  }

  function draw() {
    turn += 1;
    dyeSprites();
    const plain = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const k = fading ? ease(clamp(fading.age / FADE, 0, 1)) : 1;
    if (fading) {
      ctx.globalAlpha = 1 - k;
      ctx.drawImage(fading.wash, 0, 0, canvas.width, canvas.height);
    }
    ctx.globalAlpha = k;
    ctx.drawImage(wash, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;

    drawShoal(ctx, pond, light, {
      dpr, version, turn, fading, still: calm.matches || !frame,
      // at night every koi swims in its own small pool of lamplight
      under: light.halo > 0.01 && ((f) => {
        const r = f.length * 1.15;
        plain();
        ctx.globalAlpha = light.halo;
        ctx.drawImage(dyed.glint, f.px[12] - r, f.py[12] - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
      }),
    });

    plain();
    drawStreams(ctx, streams, pond, time, light.stream, light.streamLight, (x) => (besideNav(x) ? 0.35 : 1));
    drawRipples(ctx, ripples, pond.scale, light);

    if (light.glintLight > 0.01) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i += 1) {
        const on = Math.max(0, Math.sin(time * (0.5 + (i % 5) * 0.16) + i * 2.4)) ** 3 * light.glintLight;
        if (on < 0.02) continue;
        const w = (9 + ((i * 7) % 15)) * pond.scale;
        const x = (0.5 + ((i * 0.618) % 0.5)) * pond.width + Math.sin(time * 0.3 + i) * 8;
        ctx.globalAlpha = on;
        ctx.drawImage(dyed.glint, x - w, ((i * 0.381) % 1) * pond.height - w * 0.12, w * 2, w * 0.24);
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    for (const p of petals) {
      const c = Math.cos(p.angle) * dpr;
      const s = Math.sin(p.angle) * dpr;
      const squash = 0.86 + 0.14 * Math.sin(time * 0.7 + p.seed);
      ctx.setTransform(c, s, -s * squash, c * squash, p.x * dpr, p.y * dpr);
      for (const [sprite, share, size] of [[dyed.petal, 1 - light.leaf, p.size * 0.6], [dyed.maple, light.leaf, p.size * 0.85]]) {
        if (share < 0.01) continue;
        ctx.globalAlpha = 0.9 * share;
        ctx.drawImage(sprite, -size, -size, size * 2, size * 2);
      }
    }

    for (const p of pads) {
      const a = Math.sin(time * 0.27 + p.seed) * 0.035;
      const x = p.x + Math.sin(time * 0.41 + p.seed) * 2.4;
      const y = p.y + Math.cos(time * 0.36 + p.seed) * 2;
      plain();
      ctx.globalAlpha = light.padShade;
      const wide = p.r * 1.45;
      ctx.drawImage(dyed.shade, x - 9 * pond.scale - wide, y + 15 * pond.scale - wide, wide * 2, wide * 2);
      ctx.globalAlpha = 1;
      ctx.setTransform(Math.cos(a) * dpr, Math.sin(a) * dpr, -Math.sin(a) * dpr, Math.cos(a) * dpr, x * dpr, y * dpr);
      ctx.drawImage(p.canvas, -p.half, -p.half, p.half * 2, p.half * 2);
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    step(dt);
    draw();
    frame = requestAnimationFrame(tick);
  }

  /** Runs the loop when it should run; with reduced motion it paints one still picture instead. */
  function refresh() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (calm.matches) {
      ripples = [];
      pond.koi = pond.koi.filter((f) => !f.leaving);
      draw();
    } else if (!document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function onResize() {
    resize();
    if (pond.width) draw();
  }

  function onPointer(e) {
    if (calm.matches || isCovered(e.clientX, e.clientY)) return;
    ripples.push({ x: e.clientX, y: e.clientY, strength: 1, age: 0, life: 3.6 });
    startleKoi(pond, e.clientX, e.clientY);
  }

  resize();
  // lets time pass without drawing, so the koi start out mid-swim instead of in straight lines
  for (let t = 0; t < 5; t += 1 / 30) stepKoi(pond, 1 / 30);
  if (pond.width) draw();
  refresh();
  const watch = new ResizeObserver(onResize);
  watch.observe(canvas);
  window.addEventListener('pointerdown', onPointer, { passive: true });
  document.addEventListener('visibilitychange', refresh);
  calm.addEventListener('change', refresh);

  return {
    setLight(name) {
      const next = lightOf(name);
      if (next === goal || !pond.width) return;
      // a fade that is still running is frozen as it looks now, and the new one starts from there
      let from = wash;
      if (fading) {
        from = makeCanvas(wash.width, wash.height);
        const g = from.getContext('2d');
        const k = ease(clamp(fading.age / FADE, 0, 1));
        g.globalAlpha = 1 - k;
        g.drawImage(fading.wash, 0, 0);
        g.globalAlpha = k;
        g.drawImage(wash, 0, 0);
      }
      goal = next;
      wash = paintWash(goal);
      if (calm.matches) {
        light = goal;
        version += 1;
        draw();
      } else fading = { from: light, wash: from, age: 0 };
    },
    destroy() {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('visibilitychange', refresh);
      calm.removeEventListener('change', refresh);
    },
  };
}

const LAYER = { position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none' };

/** Quiet water in the colour of the page, with koi that swim around the cards. */
export default function Backdrop({ light = 'day' }) {
  const canvasRef = useRef(null);
  const waterRef = useRef(null);
  const latest = useRef(light);
  latest.current = light;

  useEffect(() => {
    const water = createWater(canvasRef.current, latest.current);
    waterRef.current = water;
    return () => {
      waterRef.current = null;
      water.destroy();
    };
  }, []);

  useEffect(() => {
    waterRef.current?.setLight(light);
  }, [light]);

  return <canvas ref={canvasRef} style={LAYER} aria-hidden="true" />;
}
