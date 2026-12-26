// Lily leaves and lotus flowers, painted in neutral daylight; the mood recolours them later.
import { makeCanvas } from '../../lib/koi.js';
import { TAU, clamp, ease, rgba, seeded } from './paint.js';

/** A lily leaf with its notch turned to `angle`. The light on it always comes from the upper right. */
export function paintLeaf(r, dpr, seed, angle) {
  const half = r * 1.06;
  const canvas = makeCanvas(half * 2 * dpr, half * 2 * dpr);
  const ctx = canvas.getContext('2d');
  const next = seeded(seed);
  ctx.scale(dpr, dpr);
  ctx.translate(half, half);

  // a round leaf with a slightly wavy rim and the notch lilies have
  const notch = 0.2;
  const waves = [next() * TAU, next() * TAU];
  const rim = (a) => r * (0.965 + 0.018 * Math.sin(a * 5 + waves[0]) + 0.014 * Math.sin(a * 9 + waves[1]));
  const leaf = new Path2D();
  leaf.moveTo(Math.cos(angle) * r * 0.06, Math.sin(angle) * r * 0.06);
  for (let i = 0; i <= 90; i += 1) {
    const a = notch + ((TAU - notch * 2) * i) / 90;
    const soft = Math.min(1, Math.min(i, 90 - i) / 5); // soft corners at the notch
    const d = rim(a) * (0.9 + 0.1 * Math.sqrt(soft));
    leaf.lineTo(Math.cos(a + angle) * d, Math.sin(a + angle) * d);
  }
  leaf.closePath();

  const fill = ctx.createRadialGradient(r * 0.1, -r * 0.15, r * 0.05, 0, 0, r);
  fill.addColorStop(0, '#94c07a');
  fill.addColorStop(0.4, '#6aa668');
  fill.addColorStop(0.86, '#45855a');
  fill.addColorStop(1, '#5f9c62');
  ctx.fillStyle = fill;
  ctx.fill(leaf);

  ctx.save();
  ctx.clip(leaf);
  // mottling
  for (let i = 0; i < 26; i += 1) {
    const a = next() * TAU;
    const d = Math.sqrt(next()) * r;
    const s = r * (0.08 + next() * 0.2);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    const spot = ctx.createRadialGradient(x, y, 0, x, y, s);
    const tone = next() < 0.5 ? [186, 214, 130] : [22, 84, 66];
    spot.addColorStop(0, rgba(tone, 0.17));
    spot.addColorStop(1, rgba(tone, 0));
    ctx.fillStyle = spot;
    ctx.fillRect(x - s, y - s, s * 2, s * 2);
  }
  // veins, forking near the rim
  ctx.lineCap = 'round';
  const veins = 13;
  const at = (a, d) => [Math.cos(a) * r * d, Math.sin(a) * r * d];
  for (let i = 0; i < veins; i += 1) {
    const a = angle + notch + 0.12 + ((TAU - notch * 2 - 0.24) * i) / (veins - 1);
    const bow = (next() - 0.5) * 0.12;
    ctx.strokeStyle = 'rgba(214, 236, 176, 0.34)';
    ctx.lineWidth = r * 0.016;
    ctx.beginPath();
    ctx.moveTo(...at(a, 0.05));
    ctx.quadraticCurveTo(...at(a + bow, 0.35), ...at(a, 0.62));
    ctx.stroke();
    ctx.lineWidth = r * 0.009;
    ctx.beginPath();
    for (const fork of [-0.13, 0.13]) {
      ctx.moveTo(...at(a, 0.62));
      ctx.quadraticCurveTo(...at(a + fork * 0.35, 0.78), ...at(a + fork, 0.94));
    }
    ctx.stroke();
  }
  const sheen = ctx.createLinearGradient(r * 0.7, -r * 0.8, -r * 0.5, r * 0.7);
  sheen.addColorStop(0, 'rgba(244, 252, 220, 0.34)');
  sheen.addColorStop(0.4, 'rgba(220, 240, 200, 0.06)');
  sheen.addColorStop(1, 'rgba(8, 54, 58, 0.36)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-half, -half, half * 2, half * 2);
  ctx.restore();

  const lip = ctx.createLinearGradient(r, -r, -r, r);
  lip.addColorStop(0, 'rgba(240, 252, 216, 0.75)');
  lip.addColorStop(0.5, 'rgba(170, 206, 150, 0.3)');
  lip.addColorStop(1, 'rgba(14, 62, 58, 0.45)');
  ctx.strokeStyle = lip;
  ctx.lineWidth = Math.max(0.8, r * 0.02);
  ctx.stroke(leaf);
  return { raw: canvas, half };
}

// Inside of a petal from root to tip, its darker back, and the glow the flower has at night.
export const FLOWERS = [
  { inner: [255, 240, 238], tip: [246, 160, 184], back: [226, 118, 152], glow: [255, 178, 202] }, // pink
  { inner: [255, 255, 250], tip: [250, 238, 236], back: [226, 212, 214], glow: [238, 240, 255] }, // white
  { inner: [255, 226, 228], tip: [232, 112, 150], back: [200, 78, 122], glow: [255, 146, 184] }, // rose
  { inner: [255, 251, 226], tip: [250, 224, 150], back: [226, 188, 104], glow: [255, 226, 160] }, // pale gold
];

/*
 * The flower is a small model in three dimensions, seen from above and slightly from the front.
 * Each ring of petals hangs on a hinge: `shut` and `wide` are how far its petals lean away from
 * upright at the root (radians), and the second number how much they bend further towards the tip.
 */
const RINGS = [
  { n: 4, len: 0.62, width: 0.17, turn: 0.5, shut: [0.95, -1.3], wide: [1.62, -0.1], wait: 0, leaf: true },
  { n: 8, len: 1.0, width: 0.255, turn: 0.1, shut: [0.86, -1.84], wide: [1.6, -0.42], wait: 0 },
  { n: 8, len: 0.94, width: 0.25, turn: 0.49, shut: [0.74, -1.62], wide: [1.34, -0.42], wait: 0.12 },
  { n: 7, len: 0.8, width: 0.22, turn: 0.2, shut: [0.58, -1.3], wide: [1.16, -0.46], wait: 0.24 },
  { n: 6, len: 0.56, width: 0.17, turn: 0.7, shut: [0.42, -0.98], wide: [1.0, -0.6], wait: 0.36 },
];
const LAST_WAIT = 0.36;
const TILT = 0.62; // how far the view leans from straight above
const SIN = Math.sin(TILT);
const COS = Math.cos(TILT);
const STEPS = 12;
const LIGHT = [0.5, -0.42, 0.76]; // towards the light: right, away from the viewer, up

/** Width of a petal along its length: narrow root, full belly, pointed tip. */
const outline = Array.from({ length: STEPS + 1 }, (_, i) => {
  const s = i / STEPS;
  return (0.2 + 0.8 * Math.sin(Math.PI * 0.5 * clamp(s / 0.58, 0, 1))) * Math.sqrt(Math.max(0, 1 - clamp((s - 0.45) / 0.55, 0, 1) ** 2.3));
});

const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const shadeOf = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];

/** Works out one petal: its outline on screen, how near it is, and how the light meets it. */
function bendPetal(ring, angle, open, r) {
  const lean = ring.shut[0] + (ring.wide[0] - ring.shut[0]) * open;
  const curl = ring.shut[1] + (ring.wide[1] - ring.shut[1]) * open;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const step = (ring.len * r) / STEPS;
  const cup = 0.95 - 0.4 * open; // closed petals wrap around the bud
  let out = r * (0.05 + 0.09 * open);
  let up = 0;
  const left = [];
  const right = [];
  const spine = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const phi = lean + curl * (i / STEPS);
    const half = ring.width * r * outline[i];
    const side = half * Math.cos(cup);
    const lift = half * Math.sin(cup) * 0.8;
    // the edges stand off the middle, towards the inside of the flower
    const eo = out - Math.cos(phi) * lift;
    const eu = up + Math.sin(phi) * lift;
    left.push([eo * ca - side * sa, (eo * sa + side * ca) * COS - eu * SIN]);
    right.push([eo * ca + side * sa, (eo * sa - side * ca) * COS - eu * SIN]);
    spine.push([out * ca, out * sa * COS - up * SIN]);
    out += Math.sin(phi) * step;
    up += Math.cos(phi) * step;
  }
  const phi = lean + curl * 0.55;
  const normal = [-Math.cos(phi) * ca, -Math.cos(phi) * sa, Math.sin(phi)]; // of the inside
  const facing = normal[1] * SIN + normal[2] * COS;
  const lit = normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2];
  const reach = out * 0.55;
  return { left, right, spine, facing, lit, near: reach * sa * SIN + up * 0.55 * COS };
}

function drawPetal(ctx, petal, ring, flower, r, dpr) {
  const { left, right, spine, facing, lit } = petal;
  const inside = ease(clamp(facing * 2.2 + 0.5, 0, 1));
  const light = 0.92 + 0.14 * (facing > 0 ? lit : -lit);
  const path = new Path2D();
  path.moveTo(...left[0]);
  for (let i = 1; i <= STEPS; i += 1) path.lineTo(...left[i]);
  for (let i = STEPS; i >= 0; i -= 1) path.lineTo(...right[i]);
  path.closePath();

  const green = ring.leaf;
  const root = green ? [120, 158, 92] : mix3(shadeOf(flower.back, 0.86), shadeOf(flower.inner, 0.9), inside);
  const belly = green ? [136, 172, 104] : mix3(flower.back, flower.inner, inside);
  const tip = green ? [168, 150, 112] : mix3(mix3(flower.back, flower.tip, 0.5), flower.tip, inside);
  const fill = ctx.createLinearGradient(...spine[0], ...spine[STEPS]);
  fill.addColorStop(0, rgba(shadeOf(root, light * 0.9), 1));
  fill.addColorStop(0.42, rgba(shadeOf(belly, light), 1));
  fill.addColorStop(0.8, rgba(shadeOf(mix3(belly, tip, 0.65), light * 1.02), 1));
  fill.addColorStop(1, rgba(shadeOf(tip, light * 1.02), 1));
  ctx.shadowColor = 'rgba(84, 24, 56, 0.38)';
  ctx.shadowBlur = r * 0.08 * dpr;
  ctx.shadowOffsetX = -r * 0.012 * dpr;
  ctx.shadowOffsetY = r * 0.02 * dpr;
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.shadowColor = 'transparent';

  // fine veins and a thin bright rim
  ctx.lineWidth = Math.max(0.35, r * 0.009);
  ctx.strokeStyle = rgba(green ? [70, 100, 60] : shadeOf(flower.back, 0.92), 0.26);
  ctx.beginPath();
  for (const side of [left, spine, right]) {
    const k = side === spine ? 0 : 0.55;
    for (let i = 2; i <= STEPS - 1; i += 1) {
      const x = spine[i][0] + (side[i][0] - spine[i][0]) * k;
      const y = spine[i][1] + (side[i][1] - spine[i][1]) * k;
      if (i === 2) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 + 0.25 * inside})`;
  ctx.lineWidth = Math.max(0.4, r * 0.011);
  ctx.stroke(path);
}

function drawHeart(ctx, r, open, flower) {
  const k = 0.4 + 0.6 * open;
  const y = -r * 0.17 * SIN;
  ctx.fillStyle = rgba(shadeOf(mix3(flower.back, [214, 170, 84], 0.35), 0.92), 1); // where the petals meet
  ctx.beginPath();
  ctx.ellipse(0, y * 0.35, r * 0.2 * k, r * 0.19 * k, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#efc15e';
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * TAU;
    const d = r * (0.19 + 0.05 * Math.sin(i * 7.3)) * k;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * d, y + Math.sin(a) * d * COS, r * 0.026, r * 0.02, a, 0, TAU);
    ctx.fill();
  }
  const pod = ctx.createRadialGradient(r * 0.04, y - r * 0.06, 0, 0, y, r * 0.17);
  pod.addColorStop(0, '#fbeeb0');
  pod.addColorStop(1, '#cfae58');
  ctx.fillStyle = pod;
  ctx.beginPath();
  ctx.ellipse(0, y - r * 0.02, r * 0.14 * k, r * 0.14 * k * COS, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(116, 84, 30, 0.6)';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 6) * TAU;
    const d = i === 6 ? 0 : r * 0.08 * k;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, y - r * 0.02 + Math.sin(a) * d * COS, r * 0.014, 0, TAU);
    ctx.fill();
  }
}

/** Paints a flower that is `open` (0 a closed bud, 1 fully open) and `r` pixels wide, into `into` if given. */
export function paintLotus(r, dpr, flower, turn, open, into) {
  const half = r * 1.3;
  const canvas = into || makeCanvas(half * 2 * dpr, half * 2 * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(dpr, dpr);
  ctx.translate(half, half);

  // the shadow it throws on its leaf grows as it opens
  const wide = r * (0.5 + 0.55 * open);
  const dim = ctx.createRadialGradient(-r * 0.08, r * 0.12, wide * 0.25, -r * 0.08, r * 0.12, wide);
  dim.addColorStop(0, 'rgba(6, 40, 36, 0.5)');
  dim.addColorStop(1, 'rgba(6, 40, 36, 0)');
  ctx.fillStyle = dim;
  ctx.fillRect(-half, -half, half * 2, half * 2);

  const size = 1.42 - 0.42 * ease(open); // seen from above a bud looks short, so it is drawn larger
  const items = [{ near: r * 0.24 * COS * open, heart: true }];
  RINGS.forEach((ring, k) => {
    for (let i = 0; i < ring.n; i += 1) {
      const lag = 0.05 * Math.sin(i * 2.4 + k); // petals of a ring never move in step
      const own = ease(clamp((open * (1 + LAST_WAIT + 0.1) - ring.wait - lag * (open < 1 ? 1 : 0)) / 1, 0, 1));
      const angle = turn + ring.turn + (i / ring.n) * TAU + 0.05 * Math.sin(i * 5.1 + k * 2);
      items.push({ ...bendPetal(ring, angle, own, r * size), ring });
    }
  });
  items.sort((a, b) => a.near - b.near);
  for (const item of items) {
    if (item.heart) drawHeart(ctx, r * size, open, flower);
    else drawPetal(ctx, item, item.ring, flower, r * size, dpr);
  }
  return { raw: canvas, half };
}
