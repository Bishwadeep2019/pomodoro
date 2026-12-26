// The lily pads: where they float, which of them carry a flower, and how the flowers open.
import { gradeSprite, makeCanvas } from '../../lib/koi.js';
import { clamp, dye, ease, isSlim } from './paint.js';
import { FLOWERS, paintLeaf, paintLotus } from './lotus.js';

const OPENING = 4.2; // seconds a bud takes to unfold
const CLOSING = 2.2;
const ALWAYS = 5; // pads that are there even without a flower

/*
 * Each pad has a radius, a flower and a place for wide and for narrow banners, as shares of the
 * width and the height. The upper left stays free for the greeting. The order is the order in
 * which they bloom.
 */
const PADS = [
  { r: 80, flower: 0, wide: [0.755, 0.68], slim: [0.66, 0.7] },
  { r: 58, flower: 1, wide: [0.615, 0.46], slim: [0.38, 0.76] },
  { r: 70, flower: 2, wide: [0.918, 0.77], slim: [0.93, 0.84] },
  { r: 46, flower: 3, wide: [0.655, 0.84], slim: [0.9, 0.62] },
  { r: 50, flower: 1, wide: [0.957, 0.46], slim: [0.13, 0.72] },
  { r: 40, flower: 0, wide: [0.553, 0.74], slim: [0.27, 0.6] },
  { r: 42, flower: 2, wide: [0.845, 0.94], slim: [0.5, 0.6] },
  { r: 36, flower: 3, wide: [0.69, 0.2], slim: [0.28, 0.9] },
  { r: 44, flower: 0, wide: [0.47, 0.93], slim: [0.53, 0.9] },
  { r: 54, flower: 1, wide: [0.385, 0.87], slim: [0.79, 0.85] },
  { r: 46, flower: 0, wide: [0.302, 0.99], slim: [1.01, 0.72] },
  { r: 38, flower: 3, wide: [0.798, 0.38], slim: [0.7, 0.92] },
  { r: 36, flower: 2, wide: [0.562, 1], slim: [0.08, 0.55] },
  { r: 32, flower: 1, wide: [0.5, 0.6], slim: [0.72, 0.55] },
  // small leaves that only keep the others company
  { r: 25, wide: [0.695, 0.44], slim: [0.52, 0.72] },
  { r: 21, wide: [0.824, 0.72], slim: [0.8, 0.74] },
  { r: 24, wide: [0.606, 0.72], slim: [0.16, 0.85] },
  { r: 19, wide: [0.6, 0.16], slim: [0.4, 0.62] },
];
const SLOTS = PADS.filter((p) => p.flower !== undefined).length;

const toward = (v, goal, by) => (v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by));

/** `onOpen(x, y)` is called when a bud begins to unfold. */
export function createLilies({ buds, blooms }, onOpen) {
  let size = { width: 0, height: 0, scale: 0, dpr: 0 };
  let glows = [];
  let shadow = null;
  let turn = 0;
  const wanted = { buds: 0, blooms: 0 };
  const pads = PADS.map((spec, i) => ({
    spec, i, seed: i * 1.7,
    x: 0, y: 0,
    here: 0, bud: 0, bloom: 0, // how much of the leaf, the flower and its opening there is, 0–1
    leaf: null, lotus: null, painted: -1,
  }));

  const goalOf = (p) => {
    const slot = p.spec.flower !== undefined;
    return {
      here: slot ? +(p.i < Math.max(ALWAYS, wanted.buds)) : 1,
      bud: +(slot && p.i < wanted.buds),
      bloom: +(slot && p.i < wanted.blooms),
    };
  };

  function setCounts(next, atOnce) {
    wanted.buds = clamp(Math.round(next.buds) || 0, 0, SLOTS);
    wanted.blooms = clamp(Math.round(next.blooms) || 0, 0, wanted.buds);
    if (atOnce) pads.forEach((p) => Object.assign(p, goalOf(p)));
  }
  setCounts({ buds, blooms }, true);

  return {
    setCounts,

    resize(next) {
      const repaint = next.scale !== size.scale || next.dpr !== size.dpr;
      size = next;
      for (const p of pads) {
        const slim = isSlim(next.width, next.height);
        const [u, v] = slim ? p.spec.slim : p.spec.wide;
        p.r = p.spec.r * size.scale * (slim ? 0.8 : 1);
        p.x = u * next.width;
        p.y = v * next.height;
        if (!repaint) continue;
        p.leaf = paintLeaf(p.r, size.dpr, 97 + p.i * 131, p.i * 2.1 + 0.6);
        p.lotus = null;
      }
    },

    step(dt) {
      for (const p of pads) {
        const goal = goalOf(p);
        if (goal.bloom && !p.bloom) onOpen(p.x, p.y, p.r);
        p.here = toward(p.here, goal.here, dt / 0.9);
        // a flower closes before it goes under, and the bud comes up before it opens
        if (goal.bud || !p.bloom) p.bud = toward(p.bud, goal.bud, dt / 0.9);
        if (p.bud === 1 || !goal.bloom) p.bloom = toward(p.bloom, goal.bloom, dt / (goal.bloom ? OPENING : CLOSING));
      }
    },

    /** Leaves, then flowers, so no leaf ever covers a flower. `fresh` is false while the light is changing. */
    draw(ctx, time, light, version, fresh, art) {
      const { scale, dpr } = size;
      if (!glows.length) glows = FLOWERS.map((f) => dye(art.glow, f.glow));
      if (!shadow) shadow = makeCanvas(art.glow.width, art.glow.height);
      if (shadow.version !== version) {
        dye(art.shade, light.shadow, shadow);
        shadow.version = version;
      }
      turn += 1;

      const each = (paint) => {
        for (const p of pads) {
          if (!p.here) continue;
          const x = Math.sin(time * 0.41 + p.seed) * 2.6;
          const y = Math.cos(time * 0.36 + p.seed * 1.3) * 2.2;
          const grow = 0.55 + 0.45 * ease(p.here);
          paint(p, p.x + x, p.y + y, grow, ease(p.here));
        }
      };

      const flat = (p, x, y, grow) => {
        const a = Math.sin(time * 0.27 + p.seed) * 0.035;
        const swell = (1 + Math.sin(time * 0.6 + p.seed) * 0.006) * grow * dpr;
        const c = Math.cos(a) * swell;
        const s = Math.sin(a) * swell;
        ctx.setTransform(c, s, -s, c, x * dpr, y * dpr);
      };
      const grade = (sprite, tone, i) => {
        if (sprite.version === version || (!fresh && sprite.canvas && (turn + i) % 3)) return;
        sprite.canvas = gradeSprite(sprite.raw, tone, sprite.canvas);
        sprite.version = version;
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      each((p, x, y, grow, alpha) => {
        const r = p.r * grow * (1.2 + 0.25 * light.shadowSoft);
        ctx.globalAlpha = alpha * 0.5 * light.shadowDark;
        ctx.drawImage(shadow, x - r - 14 * scale, y - r + 24 * scale, r * 2, r * 2);
      });
      each((p, x, y, grow, alpha) => {
        grade(p.leaf, light.leafTone, p.i);
        flat(p, x, y, grow);
        const { half, canvas } = p.leaf;
        ctx.globalAlpha = alpha;
        ctx.drawImage(canvas, -half, -half, half * 2, half * 2);
      });

      each((p, x, y, grow, alpha) => {
        if (!p.bud) return;
        const r = p.r * 0.86;
        const flower = FLOWERS[p.spec.flower];
        if (!p.lotus || p.painted !== p.bloom) {
          p.lotus = Object.assign(p.lotus || {}, paintLotus(r, dpr, flower, p.seed * 2, p.bloom, p.lotus?.raw));
          p.lotus.version = -1;
          p.painted = p.bloom;
        }
        const moving = p.bloom > 0 && p.bloom < 1;
        if (moving) p.lotus.version = -1;
        grade(p.lotus, light.flowerTone, moving ? -turn : p.i + 5);
        const lx = x - p.r * 0.1;
        const ly = y + p.r * 0.02;
        const rise = ease(p.bud);

        // the flower glows at night, and every flower gives off a little light while it opens
        const birth = Math.sin(Math.PI * p.bloom) * 0.5;
        const breath = 0.88 + 0.12 * Math.sin(time * 0.7 + p.seed);
        const glow = (light.glow * (0.16 + 0.84 * p.bloom) * breath + birth) * alpha * rise;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (glow > 0.01) {
          const g = r * (1.5 + 0.9 * p.bloom);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(1, glow * 0.7);
          ctx.drawImage(glows[p.spec.flower], lx - g, ly - g - r * 0.15, g * 2, g * 2);
          ctx.globalCompositeOperation = 'source-over';
        }
        const half = p.lotus.half * grow * (0.4 + 0.6 * rise);
        ctx.globalAlpha = alpha * rise;
        ctx.drawImage(p.lotus.canvas, lx - half, ly - half, half * 2, half * 2);
      });
      ctx.globalAlpha = 1;
    },
  };
}
