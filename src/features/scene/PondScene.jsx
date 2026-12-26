import { useEffect, useRef } from 'react';
import { gradeSprite, makeCanvas, setKoiCount, shiftKoi, startleKoi, stepKoi } from '../../lib/koi.js';
import { paintBank, paintBranch, paintLantern, paintMaple, shadowOf } from './branch.js';
import { FLOW_ANGLE, currentAt, drawRipples, drawStreams, newStream, stepStreams } from './current.js';
import { createLilies } from './lilies.js';
import { blendLight, moodOf } from './moods.js';
import { drawShoal } from './shoal.js';
import {
  TAU, clamp, dye, ease, getCausticTile, getNetTile, isSlim, paintBeam, paintGlow, paintPetal, paintWater, rand, rgba, seeded,
} from './paint.js';

const MAX_DPR = 2;
const FADE = 1.2; // seconds from one mood to the next
const KOI = 6;
const KINDS = [0, 1, 2, 4, 3, 6]; // vermilion and white first, no dark koi: it would be lost at night

let art = null;

/** Small white or neutral sprites, painted once and shared. */
function getArt() {
  if (!art) art = { glow: paintGlow(128, 0.12), shade: paintGlow(128, 0.5), beam: paintBeam(), petal: paintPetal(18 * MAX_DPR), maple: paintMaple(20, '#cf4a26') };
  return art;
}

function createPond(canvas, first) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sprites = getArt();
  const pond = { width: 0, height: 0, scale: 1, koi: [], kinds: KINDS, likes };
  let dpr = 1;

  // the light: `mood` is where it is heading, `light` what it is right now
  let mood = moodOf(first.light);
  let light = mood.live;
  let water = null;
  let painted = new Map(); // finished pictures of the water for this window size, newest last
  let fading = null; // { from, water, age }
  let version = 1; // goes up whenever the light changes
  let dyed = {}; // white sprites in the colours of the light

  let ripples = [];
  let petals = [];
  let streams = [];
  let glints = [];
  let branches = {}; // the branch of each kind, painted when it is first needed
  let bank = null;
  let lantern = null;
  let time = rand(0, 60);
  let slide = rand(0, 60); // how far the light on the floor has moved
  let nextRipple = 2;
  let turn = 0;
  let frame = 0;
  let inView = true;
  let last = 0;

  /** The greeting is in the upper left, so the koi keep mostly to the rest. */
  function likes(x, y) {
    const u = x / pond.width;
    const v = y / pond.height;
    const free = (lo, hi, k) => ease(clamp((k - lo) / (hi - lo), 0, 1));
    return isSlim(pond.width, pond.height) ? 0.05 + free(0.4, 0.58, v) : 0.05 + Math.max(free(0.45, 0.62, u), free(0.62, 0.8, v) * 0.7);
  }

  const lilies = createLilies(first, (x, y, r) => {
    // these stay around their leaf, all others drift away with the current
    addRipple(x, y, 0.8 + r / 200, 0, 0);
    addRipple(x, y, 0.4 + r / 260, -0.9, 0);
  });

  function addRipple(x, y, strength, age = 0, drift = 0.45) {
    if (ripples.length > 14) ripples.shift();
    ripples.push({ x, y, strength, age, drift, life: 2.4 + strength * 1.4 });
  }

  function newPetal() {
    return {
      x: rand(0, pond.width),
      y: rand(0, pond.height),
      size: rand(10, 17),
      angle: rand(0, TAU),
      spin: rand(-0.12, 0.12),
      ride: rand(0.55, 0.9), // how much of the current it picks up
      seed: rand(0, TAU),
    };
  }

  /** Sparkles on the surface: thick under the sun or moon, thinner away from it. */
  function placeGlints() {
    const next = seeded(1213);
    const count = Math.round(clamp((pond.width * pond.height) / 11000, 14, 60));
    glints = Array.from({ length: count }, (_, i) => {
      const down = next() ** 1.5;
      const spread = (next() + next() - 1) * (0.14 + 0.34 * down);
      const far = i % 4 === 0;
      return {
        x: (far ? next() : 0.78 + spread) * pond.width,
        y: (far ? next() : down) * pond.height,
        size: (8 + next() ** 2 * 26) * pond.scale,
        speed: 0.5 + next() * 1.3,
        seed: next() * TAU,
        light: (far ? 0.4 : 1) * (1 - down * 0.55),
      };
    });
  }

  /** The picture of the water for the current mood. The last few are kept, so going back is instant. */
  function waterNow() {
    const picture = painted.get(mood) || paintWater(mood.still, pond.width, pond.height, pond.scale);
    painted.delete(mood);
    painted.set(mood, picture);
    if (painted.size > 3) painted.delete(painted.keys().next().value);
    return picture;
  }

  /** Repaints everything that depends on the screen size. The koi keep swimming where they are. */
  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const nextDpr = clamp(window.devicePixelRatio || 1, 1, MAX_DPR);
    if (width === pond.width && height === pond.height && nextDpr === dpr) return;
    const before = { width: pond.width, height: pond.height };
    dpr = nextDpr;
    pond.width = width;
    pond.height = height;
    pond.scale = isSlim(width, height) ? 0.62 : clamp(Math.sqrt(width * height) / 820, 0.24, 0.86);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    painted = new Map();
    water = waterNow();
    fading = null;
    light = mood.live;
    version += 1; // the new sprites want their colours
    lilies.resize({ width, height, scale: pond.scale, dpr });
    placeGlints();
    branches = {};
    // on phones a bar covers the lowest part, so the stones stand higher
    bank = isSlim(width, height) ? paintBank(150, dpr, 32) : paintBank(270 * pond.scale, dpr);
    lantern = paintLantern(24 * pond.scale, dpr);
    streams = Array.from({ length: Math.round(clamp((width * height) / 34000, 5, 16)) }, () => {
      const s = newStream(pond);
      s.age = rand(0, s.life);
      return s;
    });
    if (before.width) {
      petals.forEach((p) => {
        p.x *= width / before.width;
        p.y *= height / before.height;
      });
      if (calm.matches) {
        pond.koi.forEach((f) => shiftKoi(f, (f.x * width) / before.width, (f.y * height) / before.height, pond.scale));
      }
    } else {
      petals = Array.from({ length: 5 }, newPetal);
    }
  }

  function setMood(name) {
    const next = moodOf(name);
    if (next === mood) return;
    // a fade that is still running is frozen as it looks now, and the new one starts from there
    let from = water;
    if (fading) {
      from = makeCanvas(pond.width, pond.height);
      drawWater(from.getContext('2d'));
    }
    mood = next;
    water = waterNow();
    if (calm.matches) {
      fading = null;
      light = mood.live;
      version += 1;
    } else fading = { from: light, water: from, age: 0 };
  }

  function step(dt) {
    if (fading) {
      fading.age += dt;
      const k = fading.age / FADE;
      light = k >= 1 ? mood.live : blendLight(fading.from, mood.live, ease(k));
      version += 1;
      if (k >= 1) fading = null;
    }
    stepKoi(pond, dt);
    lilies.step(dt);

    nextRipple -= dt;
    if (nextRipple <= 0) {
      nextRipple = rand(2.5, 6.5) / light.pace;
      const f = pond.koi[Math.floor(Math.random() * pond.koi.length)];
      // now and then a koi touches the surface, otherwise something small lands on it
      if (f && Math.random() < 0.55) addRipple(f.x, f.y, rand(0.25, 0.45));
      else addRipple(rand(0.04, 0.96) * pond.width, rand(0.04, 0.96) * pond.height, rand(0.2, 0.6));
    }

    const flow = dt * light.pace; // everything the water carries goes at its pace
    time += flow;
    slide += pond.scale * flow;
    for (const r of ripples) {
      const [vx, vy] = currentAt(r.x, r.y, time, pond.scale);
      r.age += dt;
      r.x += vx * r.drift * flow;
      r.y += vy * r.drift * flow;
    }
    ripples = ripples.filter((r) => r.age < r.life);

    for (const p of petals) {
      const [vx, vy] = currentAt(p.x, p.y, time, pond.scale);
      p.x += (vx * p.ride + Math.sin(time * 0.4 + p.seed) * 4) * flow;
      p.y += (vy * p.ride + Math.cos(time * 0.33 + p.seed) * 3) * flow;
      p.angle += (p.spin + Math.sin(time * 0.5 + p.seed) * 0.1) * flow;
      if (p.x > pond.width + 20) {
        p.x = -20;
        p.y = rand(-0.05, 0.95) * pond.height;
      }
      if (p.y > pond.height + 20) p.y = -20;
    }

    stepStreams(streams, pond, time, flow);
  }

  /* ---------- drawing, from the floor up ---------- */

  function drawWater(g) {
    g.globalAlpha = 1;
    g.drawImage(fading ? fading.water : water, 0, 0, g.canvas.width, g.canvas.height);
    if (!fading) return;
    g.globalAlpha = ease(clamp(fading.age / FADE, 0, 1));
    g.drawImage(water, 0, 0, g.canvas.width, g.canvas.height);
    g.globalAlpha = 1;
  }

  /** Brings the white sprites and the floating petals into the colours of the light. */
  function dyeSprites() {
    if (dyed.version === version) return;
    dyed = {
      version,
      caustic: dye(getCausticTile(), light.caustic, dyed.caustic),
      net: dye(getNetTile(), light.caustic, dyed.net),
      hush: dye(sprites.shade, light.hush, dyed.hush),
      mist: dyed.mist || dye(sprites.shade, [255, 251, 243]),
      glint: dye(sprites.glow, light.glint, dyed.glint),
      beam: dye(sprites.beam, light.beam, dyed.beam),
      petal: gradeSprite(sprites.petal, light.flowerTone, dyed.petal),
      maple: gradeSprite(sprites.maple, light.flowerTone, dyed.maple),
      bank: gradeSprite(bank.raw, light.stoneTone, bank.toned),
    };
  }

  function drawCaustics() {
    ctx.globalCompositeOperation = 'lighter';
    const layers = [
      { tile: dyed.caustic, size: 460, stretch: 1.9, turn: 0.05, by: slide * 58, alpha: light.causticA * (1 + 0.18 * Math.sin(time * 0.31)) },
      { tile: dyed.caustic, size: 700, stretch: 2.3, turn: -0.07, by: slide * 36, alpha: light.causticB * (1 + 0.2 * Math.sin(time * 0.23 + 2)) },
      { tile: dyed.net, size: 560, stretch: 1.3, turn: 0.3, by: slide * 21, alpha: light.netA * (1 + 0.14 * Math.sin(time * 0.4 + 1)) },
      { tile: dyed.net, size: 410, stretch: 1.45, turn: -0.42, by: slide * -13, alpha: light.netB * (1 + 0.18 * Math.sin(time * 0.33 + 4)) },
    ];
    const corner = Math.hypot(pond.width, pond.height);
    layers.forEach((layer) => {
      if (layer.alpha < 0.004) return;
      // the light is stretched along the current and slides with it
      const ky = (layer.size * pond.scale) / layer.tile.width;
      const kx = ky * layer.stretch;
      const span = layer.tile.width * kx;
      const by = ((layer.by % span) + span) % span;
      const angle = FLOW_ANGLE + layer.turn;
      const c = Math.cos(angle) * dpr;
      const s = Math.sin(angle) * dpr;
      ctx.setTransform(c * kx, s * kx, -s * ky, c * ky, c * by, s * by);
      ctx.globalAlpha = Math.min(1, layer.alpha);
      ctx.fillStyle = ctx.createPattern(layer.tile, 'repeat');
      ctx.fillRect(-(span + corner) / kx, -corner / ky, (span + corner * 2) / kx, (corner * 2) / ky);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** A soft veil over the upper left, where the greeting is. */
  function drawHush() {
    const { width, height } = pond;
    const slim = isSlim(width, height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 0.8;
    ctx.drawImage(dyed.hush, width * (slim ? -0.35 : -0.16), height * -0.34, width * (slim ? 1.45 : 0.82), height * (slim ? 0.95 : 1.3));
    ctx.globalAlpha = 1;
  }

  /** Short flat sparkles that come and go. */
  function drawGlints() {
    if (light.glintLight < 0.01) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const g of glints) {
      const k = Math.max(0, Math.sin(time * g.speed + g.seed)) ** 2.5 * g.light * light.glintLight;
      if (k < 0.02) continue;
      const w = g.size * (0.7 + 0.5 * k);
      const x = g.x + Math.sin(time * 0.3 + g.seed) * 9;
      ctx.globalAlpha = Math.min(1, k);
      ctx.drawImage(dyed.glint, x - w, g.y - w * 0.13, w * 2, w * 0.26);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawPetals() {
    for (const p of petals) {
      const size = p.size * (0.7 + 0.3 * pond.scale);
      const c = Math.cos(p.angle);
      const s = Math.sin(p.angle);
      const squash = 0.86 + 0.14 * Math.sin(time * 0.7 + p.seed);
      ctx.setTransform(c * dpr, s * dpr, -s * squash * dpr, c * squash * dpr, p.x * dpr, p.y * dpr);
      if (light.maple < 1) {
        ctx.globalAlpha = 0.9 * (1 - light.maple);
        ctx.drawImage(dyed.petal, -size * 0.6, -size * 0.6, size * 1.2, size * 1.2);
      }
      if (light.maple > 0) {
        ctx.globalAlpha = 0.95 * light.maple;
        ctx.drawImage(dyed.maple, -size * 0.85, -size * 0.85, size * 1.7, size * 1.7);
      }
    }
    ctx.globalAlpha = 1;
  }

  /**
   * The branch that reaches in from the upper right, with its shadow on the water. `share` of each
   * kind is there: cherry by day, maple at dusk, bare with a lantern at night.
   */
  function drawBranch(shadowOnly) {
    const { width, height, scale } = pond;
    const slim = isSlim(width, height);
    const size = slim ? 168 : Math.min(width * 0.29, 400 * scale);
    const x = width + size * 0.04;
    const y = slim ? height * 0.46 : -size * 0.03;
    const sway = Math.sin(time * 0.5) * 0.006 + Math.sin(time * 0.83) * 0.004;
    const place = (dx, dy, angle) => {
      const c = Math.cos(angle) * dpr;
      const s = Math.sin(angle) * dpr;
      ctx.setTransform(c, s, -s, c, (x + dx) * dpr, (y + dy) * dpr);
    };
    for (const [kind, share] of [['cherry', light.cherry], ['maple', light.maple], ['bare', light.lantern]]) {
      if (share < 0.01) continue;
      if (!branches[kind]) {
        branches[kind] = paintBranch(kind, size, dpr);
        branches[kind].shadow = shadowOf(branches[kind], dpr);
      }
      const b = branches[kind];
      if (shadowOnly) {
        place(-26 * scale, 46 * scale, sway * 0.7);
        ctx.globalAlpha = share * light.branchShadow;
        ctx.drawImage(b.shadow, -b.root.x, -b.root.y, b.wide, b.high);
      } else {
        place(0, 0, sway);
        ctx.globalAlpha = share;
        if (kind === 'bare') {
          const swing = Math.sin(time * 0.9) * 0.035;
          ctx.translate(b.hook.x, b.hook.y);
          ctx.rotate(swing);
          ctx.globalCompositeOperation = 'lighter';
          const r = lantern.wide * 2.6 * (1 + 0.02 * Math.sin(time * 7) * Math.sin(time * 2.3));
          ctx.globalAlpha = share * 0.5;
          ctx.drawImage(dyed.glint, -r, lantern.heart - r, r * 2, r * 2);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = share;
          ctx.drawImage(lantern.canvas, -lantern.wide / 2, 0, lantern.wide, lantern.high);
          place(0, 0, sway);
        }
        ctx.drawImage(b.canvas, -b.root.x, -b.root.y, b.wide, b.high);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawBank() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 0.5 + light.branchShadow;
    ctx.drawImage(bank.dark, 0, pond.height - bank.high, bank.wide, bank.high);
    ctx.globalAlpha = 1;
    ctx.drawImage(dyed.bank, 0, pond.height - bank.high, bank.wide, bank.high);
    bank.toned = dyed.bank;
  }

  /** What hangs in the air above the pond: shafts of light and mist. */
  function drawAir() {
    const { width, height, scale } = pond;
    if (light.beamLight > 0.01) {
      const long = Math.hypot(width, height) * 1.05;
      for (let i = 0; i < 5; i += 1) {
        const sway = Math.sin(time * 0.11 + i * 2.1);
        const angle = 0.86 + i * 0.05 + sway * 0.012; // from the upper right to the lower left
        const c = Math.cos(angle) * dpr;
        const s = Math.sin(angle) * dpr;
        const wide = (150 + 70 * ((i * 3) % 4)) * scale;
        ctx.setTransform(c, s, -s, c, width * (0.62 + i * 0.15) * dpr, -height * 0.12 * dpr);
        ctx.globalAlpha = Math.min(1, light.beamLight * (0.7 + 0.3 * Math.sin(time * 0.17 + i * 1.7)));
        ctx.drawImage(dyed.beam, -wide / 2, 0, wide, long);
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (light.mist > 0.01) {
      for (let i = 0; i < 7; i += 1) {
        const w = (520 + 130 * (i % 3)) * scale;
        const span = width + w * 2;
        const x = ((i * 0.377 * span + time * (7 + (i % 3) * 3)) % span) - w;
        const y = height * [0.04, 0.9, 0.3, 0.72, 0.99, 0.52, 0.14][i] + Math.sin(time * 0.09 + i) * 16;
        ctx.globalAlpha = Math.min(1, light.mist * (0.62 + 0.2 * Math.sin(time * 0.13 + i * 2)));
        ctx.drawImage(dyed.mist, x - w, y - w * 0.26, w * 2, w * 0.52);
      }
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    turn += 1;
    dyeSprites();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawWater(ctx);
    drawShoal(ctx, pond, light, { dpr, version, turn, fading, still: calm.matches || !frame });
    drawCaustics();
    drawBranch(true);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    drawStreams(ctx, streams, pond, time, light.stream, light.streamLight);
    ctx.globalCompositeOperation = 'source-over';
    drawHush();
    drawGlints();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRipples(ctx, ripples, pond.scale, light);
    drawPetals();
    drawBank();
    lilies.draw(ctx, time, light, version, !fading, sprites);
    drawBranch(false);
    drawAir();
  }

  function tick(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    step(dt);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  /** Runs the loop when it should run; with reduced motion it paints one still picture instead. */
  function refresh() {
    stop();
    if (calm.matches) {
      ripples = [];
      pond.koi = pond.koi.filter((f) => !f.leaving);
      draw();
    } else if (!document.hidden && inView) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function onResize() {
    resize();
    if (water) draw(); // resizing clears the canvas, so repaint before the browser shows it
  }

  function onPointer(e) {
    if (calm.matches) return;
    const box = canvas.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    if (x < 0 || y < 0 || x > box.width || y > box.height) return;
    addRipple(x, y, 1);
    startleKoi(pond, x, y);
  }

  /** Lets time pass without drawing, so the koi start out mid-swim instead of in straight lines. */
  function settle(koi, seconds) {
    const quiet = { ...pond, koi };
    for (let t = 0; t < seconds; t += 1 / 30) stepKoi(quiet, 1 / 30);
  }

  resize();
  setKoiCount(pond, KOI, true);
  settle(pond.koi, 5);
  draw();
  refresh();
  const watch = new ResizeObserver(onResize);
  watch.observe(canvas);
  const look = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === inView) return;
    inView = entry.isIntersecting;
    refresh();
  });
  look.observe(canvas);
  window.addEventListener('pointerdown', onPointer, { passive: true });
  document.addEventListener('visibilitychange', refresh);
  calm.addEventListener('change', refresh);

  return {
    set({ light: name, blooms, buds }) {
      setMood(name);
      lilies.setCounts({ blooms, buds }, calm.matches);
      if (calm.matches) draw();
    },
    destroy() {
      stop();
      watch.disconnect();
      look.disconnect();
      window.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('visibilitychange', refresh);
      calm.removeEventListener('change', refresh);
    },
  };
}

/**
 * A koi pond seen from above. It fills its parent. `buds` lily pads carry a lotus and `blooms` of
 * them are open. Everything can change at any time; the pond moves on from where it is.
 */
export default function PondScene({ light = 'day', blooms = 0, buds = 0 }) {
  const canvasRef = useRef(null);
  const pondRef = useRef(null);
  const latest = useRef(null);
  latest.current = { light, blooms, buds };

  useEffect(() => {
    const pond = createPond(canvasRef.current, latest.current);
    pondRef.current = pond;
    return () => {
      pondRef.current = null;
      pond.destroy();
    };
  }, []);

  useEffect(() => {
    pondRef.current?.set({ light, blooms, buds });
  }, [light, blooms, buds]);

  return <canvas ref={canvasRef} className="scene__pond" aria-hidden="true" />;
}
