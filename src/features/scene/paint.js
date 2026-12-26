// Everything in the pond that is painted once and then only moved around.
import { makeCanvas } from '../../lib/koi.js';

export const TAU = Math.PI * 2;
export const CAUSTIC = 768; // size of the light tile

/** Phones show the banner almost square; everything else, small previews too, is wide. */
export const isSlim = (width, height) => width < 600 && height > width * 0.8;

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const rand = (lo, hi) => lo + Math.random() * (hi - lo);
export const ease = (k) => k * k * (3 - 2 * k);
export const rgba = ([r, g, b], a) => `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${a})`;

/** Repeatable random numbers, so the pond looks the same after a resize or a change of light. */
export function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Changing this size keeps the shape: a round blob with a few slow waves in its outline. */
function blob(next, flat) {
  const [p, q, turn] = [next() * TAU, next() * TAU, next() * Math.PI];
  const path = new Path2D();
  for (let i = 0; i <= 40; i += 1) {
    const a = (i / 40) * TAU;
    const d = 1 + 0.07 * Math.sin(a * 2 + p) + 0.045 * Math.sin(a * 3 + q);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d * flat;
    const px = x * Math.cos(turn) - y * Math.sin(turn);
    const py = x * Math.sin(turn) + y * Math.cos(turn);
    if (i) path.lineTo(px, py);
    else path.moveTo(px, py);
  }
  path.closePath();
  return path;
}

/** Smooth pebbles, lit from the upper right like everything else in the pond. */
function paintPebbles({ tones, light, shade }) {
  const R = 44;
  const next = seeded(4711);
  return Array.from({ length: 18 }, (_, i) => {
    const canvas = makeCanvas(R * 3, R * 3);
    const ctx = canvas.getContext('2d');
    ctx.translate(R * 1.5, R * 1.5);
    ctx.scale(R, R);
    const dim = ctx.createRadialGradient(-0.14, 0.2, 0.62, -0.14, 0.2, 1.22);
    dim.addColorStop(0, `rgba(10, 40, 46, ${shade})`);
    dim.addColorStop(1, 'rgba(10, 40, 46, 0)');
    ctx.fillStyle = dim;
    ctx.fillRect(-1.5, -1.5, 3, 3);
    const shape = blob(next, 0.62 + next() * 0.3);
    ctx.fillStyle = tones[i % tones.length];
    ctx.fill(shape);
    ctx.clip(shape);
    const body = ctx.createLinearGradient(0.55, -0.7, -0.5, 0.75); // a flat, worn stone: light above, shade below
    body.addColorStop(0, `rgba(255, 255, 255, ${light})`);
    body.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
    body.addColorStop(0.5, 'rgba(12, 46, 54, 0)');
    body.addColorStop(1, `rgba(12, 46, 54, ${shade * 0.7})`);
    ctx.fillStyle = body;
    ctx.fillRect(-1.5, -1.5, 3, 3);
    return canvas;
  });
}

function paintStones(ctx, stones, width, height, scale) {
  const sprites = paintPebbles(stones);
  const next = seeded(90210);
  const put = (x, y, r) => {
    const size = (r * 3) / 2;
    ctx.drawImage(sprites[Math.floor(next() * sprites.length)], x - size, y - size, size * 2, size * 2);
  };
  // stones gather in drifts and leave open sand between them
  const drift = (x, y) =>
    0.5 + 0.28 * Math.sin(x * 0.0061 / scale + 1.2 + Math.sin(y * 0.004 / scale) * 1.6) + 0.26 * Math.sin(y * 0.0083 / scale + x * 0.0027 / scale + 4);
  const scatter = (gap, small, large, fill) => {
    for (let y = -gap; y < height + gap; y += gap) {
      for (let x = -gap; x < width + gap; x += gap) {
        const px = x + next() * gap;
        const py = y + next() * gap;
        const r = (small + next() ** 2 * (large - small)) * scale;
        if (next() < drift(px, py) ** 2.2 * fill) put(px, py, r);
        else next();
      }
    }
  };
  ctx.globalAlpha = stones.sand;
  scatter(12 * scale, 1.8, 5, 1.2);
  ctx.globalAlpha = stones.stone;
  scatter(96 * scale, 24, 62, 1.15);
  scatter(34 * scale, 8, 25, 1.3);
  ctx.globalAlpha = 1;
}

/**
 * Everything that lies over the pond floor in one see-through picture: the tint of the water, the
 * lights and the dark rim. It is worked out number by number at a sixth of the size, because
 * stacked canvas gradients add up to a visible weave of dots.
 */
function paintDepths({ veil, lights, edge }, width, height) {
  const w = Math.ceil(width / 6);
  const h = Math.ceil(height / 6);
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const size = Math.max(w, h);
  const noise = seeded(77);
  for (let y = 0; y < h; y += 1) {
    const v = y / (h - 1);
    const half = v < 0.5 ? 0 : 1;
    const part = v * 2 - half;
    const tint = veil && veil[half].map((c, i) => c + (veil[half + 1][i] - c) * part);
    for (let x = 0; x < w; x += 1) {
      let [r, g, b, a] = [0, 0, 0, 0];
      const lay = ([cr, cg, cb], alpha) => {
        r += (cr - r) * alpha;
        g += (cg - g) * alpha;
        b += (cb - b) * alpha;
        a += (1 - a) * alpha;
      };
      if (tint) lay(tint, tint[3]);
      for (const l of lights) {
        const d = Math.hypot(x - l.x * w, y - l.y * h) / (l.r * size);
        if (d < 1) lay(l.color, l.alpha * (1 - d) ** 1.6);
      }
      const rim = clamp((Math.hypot(x - w * 0.55, y - h * 0.45) / size - 0.28) / 0.5, 0, 1);
      if (rim) lay(edge.color, edge.alpha * rim);
      // r, g and b hold colour times cover; the picture wants them apart
      const o = (y * w + x) * 4;
      const dust = noise() - 0.5;
      image.data[o] = r / (a || 1) + dust;
      image.data[o + 1] = g / (a || 1) + dust;
      image.data[o + 2] = b / (a || 1) + dust;
      image.data[o + 3] = a * 255 + dust;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

let grain = null;

/** Fine grain that hides the banding soft gradients get. */
function getGrain() {
  if (grain) return grain;
  grain = makeCanvas(256, 256);
  const ctx = grain.getContext('2d');
  const image = ctx.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data.fill(Math.random() * 255, i, i + 3);
    image.data[i + 3] = 5;
  }
  ctx.putImageData(image, 0, 0);
  return grain;
}

/** The water with its floor and light, for one mood. Soft by nature, so one pixel per CSS pixel will do. */
export function paintWater(still, width, height, scale) {
  const { depth, stones } = still;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const water = ctx.createLinearGradient(0, 0, 0, height);
  depth.forEach((c, i) => water.addColorStop(i / 2, c));
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, width, height);

  // a layer of its own, so stones hide the ones below them; half size, because water blurs its floor
  const floor = makeCanvas(width / 2, height / 2);
  const fctx = floor.getContext('2d');
  fctx.scale(0.5, 0.5);
  fctx.fillStyle = stones.bed;
  fctx.fillRect(0, 0, width, height);
  paintStones(fctx, stones, width, height, scale);
  ctx.globalAlpha = stones.seen;
  ctx.drawImage(floor, 0, 0, width, height);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(paintDepths(still, width, height), -6, -6, width + 12, height + 12); // its own edges are soft

  ctx.fillStyle = ctx.createPattern(getGrain(), 'repeat');
  ctx.fillRect(0, 0, width, height);
  return canvas;
}

let causticTile = null;

/**
 * A seamless tile of light refracted by the surface, white. Worked out once at a third of its size
 * (the sums are heavy) and enlarged smoothly.
 */
export function getCausticTile() {
  if (causticTile) return causticTile;
  const N = CAUSTIC / 3;
  const small = makeCanvas(N, N);
  const sctx = small.getContext('2d');
  const image = sctx.createImageData(N, N);
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      const px = (x / N) * TAU - 250;
      const py = (y / N) * TAU - 250;
      let ix = px;
      let iy = py;
      let c = 1;
      for (let n = 0; n < 4; n += 1) {
        const t = 23 * (1 - 3.5 / (n + 1));
        const jx = px + Math.cos(t - ix) + Math.sin(t + iy);
        iy = py + Math.sin(t - iy) + Math.cos(t + ix);
        ix = jx;
        c += 1 / Math.hypot(px / (Math.sin(ix + t) / 0.005), py / (Math.cos(iy + t) / 0.005));
      }
      const light = Math.abs(1.17 - (c / 4) ** 1.4) ** 8;
      const o = (y * N + x) * 4;
      image.data.fill(255, o, o + 3);
      image.data[o + 3] = clamp(light, 0, 1) * 255;
    }
  }
  sctx.putImageData(image, 0, 0);
  const canvas = makeCanvas(CAUSTIC, CAUSTIC);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  // enlarged together with its neighbours, so the edges still match
  const around = makeCanvas(N + 16, N + 16);
  const actx = around.getContext('2d');
  actx.fillStyle = actx.createPattern(small, 'repeat');
  actx.translate(8, 8);
  actx.fillRect(-8, -8, N + 16, N + 16);
  ctx.drawImage(around, -24, -24, CAUSTIC + 48, CAUSTIC + 48);
  causticTile = canvas;
  return canvas;
}

let netTile = null;

/** A seamless net of thin bright lines, as the sun draws on the floor of shallow water: the borders between random cells. */
export function getNetTile() {
  if (netTile) return netTile;
  const N = 384;
  const CELLS = 7;
  const next = seeded(3301);
  const dots = Array.from({ length: CELLS * CELLS }, () => [next(), next()]);
  const canvas = makeCanvas(N, N);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(N, N);
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      const a = (x / N) * TAU;
      const b = (y / N) * TAU;
      // bending the plane first turns the straight borders into curves
      const u = (x / N) * CELLS + 0.22 * Math.sin(b * 3 + 1) + 0.13 * Math.sin(a * 5 + b * 2);
      const v = (y / N) * CELLS + 0.22 * Math.sin(a * 3 + 2) + 0.13 * Math.sin(b * 5 - a * 2);
      let near = 9;
      let second = 9;
      for (let j = -1; j <= 1; j += 1) {
        for (let i = -1; i <= 1; i += 1) {
          const cx = Math.floor(u) + i;
          const cy = Math.floor(v) + j;
          const [dx, dy] = dots[((cy % CELLS) + CELLS) % CELLS * CELLS + ((cx % CELLS) + CELLS) % CELLS];
          const d = Math.hypot(cx + dx - u, cy + dy - v);
          if (d < near) [near, second] = [d, near];
          else if (d < second) second = d;
        }
      }
      const gap = second - near;
      const thick = 0.05 + 0.035 * Math.sin(a * 2 + 1.5 * Math.sin(b * 2)) * Math.sin(b * 3 + 2);
      // brighter in some places than in others, never an even mesh
      const patch = 0.5 + 0.5 * Math.sin(a + 1.1 * Math.sin(b + 1)) * Math.sin(b * 2 + 0.9 * Math.sin(a) + 2);
      const line = (Math.exp(-((gap / thick) ** 1.4)) * 0.62 + Math.exp(-gap / 0.2) * 0.38) * (0.14 + 0.86 * patch);
      const o = (y * N + x) * 4;
      image.data.fill(255, o, o + 3);
      image.data[o + 3] = line * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  netTile = canvas;
  return canvas;
}

/** Gives a white sprite another colour, writing into `into`. */
export function dye(sprite, color, into) {
  const canvas = into || makeCanvas(sprite.width, sprite.height);
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(sprite, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = rgba(color, 1);
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** A round white glow. `core` is the share of it that stays bright. */
export function paintGlow(size, core) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(core, 'rgba(255, 255, 255, 0.55)');
  g.addColorStop(core + (1 - core) * 0.4, 'rgba(255, 255, 255, 0.16)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** One long shaft of light: soft on both sides, fading towards its far end. */
export function paintBeam() {
  const canvas = makeCanvas(96, 256);
  const ctx = canvas.getContext('2d');
  const across = ctx.createLinearGradient(0, 0, 96, 0);
  [[0, 0], [0.25, 0.3], [0.5, 1], [0.75, 0.3], [1, 0]].forEach(([at, a]) => across.addColorStop(at, `rgba(255, 255, 255, ${a})`));
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, 96, 256);
  ctx.globalCompositeOperation = 'destination-in';
  const along = ctx.createLinearGradient(0, 0, 0, 256);
  [[0, 0], [0.12, 1], [0.5, 0.55], [1, 0]].forEach(([at, a]) => along.addColorStop(at, `rgba(0, 0, 0, ${a})`));
  ctx.fillStyle = along;
  ctx.fillRect(0, 0, 96, 256);
  return canvas;
}

/** One cherry petal, 1 unit long, drawn at `size` pixels. */
export function paintPetal(size, [root, middle, tip] = ['#dd8ea0', '#f3b8c2', '#fbdce0']) {
  const canvas = makeCanvas(size * 1.2, size * 1.2);
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(size, size);
  const fill = ctx.createLinearGradient(-0.5, 0, 0.5, 0);
  fill.addColorStop(0, root);
  fill.addColorStop(0.4, middle);
  fill.addColorStop(1, tip);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-0.5, 0);
  ctx.bezierCurveTo(-0.25, -0.36, 0.26, -0.42, 0.5, -0.13);
  ctx.lineTo(0.39, 0);
  ctx.lineTo(0.5, 0.13);
  ctx.bezierCurveTo(0.26, 0.42, -0.25, 0.36, -0.5, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190, 96, 118, 0.35)';
  ctx.lineWidth = 0.025;
  ctx.beginPath();
  ctx.moveTo(-0.44, 0);
  ctx.quadraticCurveTo(0, 0.05, 0.3, 0);
  ctx.stroke();
  return canvas;
}
