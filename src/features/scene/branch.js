// What reaches in from the bank: a cherry branch in bloom, a maple branch, or a bare branch with a
// paper lantern; and the wet stones on the other side.
import { makeCanvas } from '../../lib/koi.js';
import { TAU, rgba, seeded } from './paint.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** A maple leaf with seven lobes, 1 unit across, its stalk at 0,0 pointing down. */
function traceMaple(ctx) {
  const lobes = [[-2.35, 0.34], [-1.62, 0.6], [-0.82, 0.82], [0, 0.96], [0.82, 0.82], [1.62, 0.6], [2.35, 0.34]];
  ctx.moveTo(0, 0.04);
  lobes.forEach(([a, long], i) => {
    const at = (angle, d) => [Math.sin(angle) * d, -Math.cos(angle) * d];
    const dent = i < lobes.length - 1 ? at((a + lobes[i + 1][0]) / 2, 0.3) : [0, 0.04];
    ctx.quadraticCurveTo(...at(a - 0.2, long * 0.62), ...at(a, long));
    ctx.quadraticCurveTo(...at(a + 0.2, long * 0.62), ...dent);
  });
  ctx.closePath();
}

export function paintMaple(size, colour) {
  const canvas = makeCanvas(size * 2.1, size * 2.1);
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(size, size);
  const c = rgb(colour);
  const fill = ctx.createRadialGradient(0, 0, 0, 0, -0.1, 1);
  fill.addColorStop(0, rgba(c.map((v) => Math.min(255, v * 1.22 + 14)), 1));
  fill.addColorStop(1, rgba(c.map((v) => v * 0.86), 1));
  ctx.fillStyle = fill;
  ctx.strokeStyle = rgba(c.map((v) => v * 0.62), 0.8);
  ctx.lineWidth = 0.035;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(0.06, 0.3, -0.04, 0.5);
  ctx.stroke();
  ctx.beginPath();
  traceMaple(ctx);
  ctx.fill();
  ctx.strokeStyle = rgba(c.map((v) => v * 0.7), 0.5);
  ctx.lineWidth = 0.018;
  ctx.beginPath();
  [[-1.62, 0.5], [-0.82, 0.7], [0, 0.84], [0.82, 0.7], [1.62, 0.5]].forEach(([a, d]) => {
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(a) * d, -Math.cos(a) * d);
  });
  ctx.stroke();
  return canvas;
}

/** A cherry blossom seen from the front, five notched petals. */
function paintBlossom(size, pale) {
  const canvas = makeCanvas(size * 2.2, size * 2.2);
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(size, size);
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i / 5) * TAU);
    const fill = ctx.createLinearGradient(0, 0, 0, -1);
    fill.addColorStop(0, pale ? '#f0a3b5' : '#e58aa3');
    fill.addColorStop(0.4, pale ? '#fbdbe1' : '#f6bfcc');
    fill.addColorStop(1, pale ? '#fff4f3' : '#fcdfe4');
    ctx.fillStyle = fill;
    ctx.shadowColor = 'rgba(150, 60, 86, 0.35)';
    ctx.shadowBlur = size * 0.12;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-0.5, -0.2, -0.56, -0.78, -0.2, -0.98);
    ctx.lineTo(0, -0.84);
    ctx.lineTo(0.2, -0.98);
    ctx.bezierCurveTo(0.56, -0.78, 0.5, -0.2, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(190, 74, 104, 0.75)';
  ctx.fillStyle = '#d9a24a';
  ctx.lineWidth = 0.035;
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * TAU;
    const d = i % 2 ? 0.42 : 0.31;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 0.05, 0, TAU);
    ctx.fill();
  }
  return canvas;
}

// The bough as a tree of lines in units of the banner's branch size, from its root at 0,0 to the
// left. Each has points and the width at its root.
const BOUGH = [
  { w: 0.066, p: [[0.12, -0.13], [-0.12, 0.02], [-0.34, 0.06], [-0.56, 0.16], [-0.78, 0.16], [-1.0, 0.25]] },
  { w: 0.03, p: [[-0.3, 0.06], [-0.41, 0.17], [-0.47, 0.29], [-0.56, 0.38]] },
  { w: 0.026, p: [[-0.5, 0.14], [-0.64, 0.04], [-0.8, 0.02], [-0.93, -0.05]] },
  { w: 0.02, p: [[-0.74, 0.16], [-0.85, 0.25], [-0.96, 0.38]] },
  { w: 0.026, p: [[-0.1, 0.02], [-0.13, 0.15], [-0.22, 0.24], [-0.24, 0.35]] },
];

function bend(points, k) {
  // a point on the smooth line through `points`
  const at = Math.min(points.length - 1.0001, k * (points.length - 1));
  const i = Math.floor(at);
  const t = at - i;
  const [a, b, c, d] = [points[i - 1] || points[i], points[i], points[i + 1], points[i + 2] || points[i + 1]];
  return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t));
}

/**
 * A branch `size` pixels long. `kind` is 'cherry', 'maple' or 'bare'. Returns the picture, where its
 * root lies in it, and where a lantern would hang.
 */
export function paintBranch(kind, size, dpr) {
  const wide = size * 1.4;
  const high = size * 0.86;
  const root = { x: size * 1.22, y: size * 0.2 };
  const canvas = makeCanvas(wide * dpr, high * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(root.x, root.y);
  const next = seeded(kind === 'maple' ? 4242 : 1717);
  const bark = { cherry: ['#6d5148', '#3c2a28', '#a58a7a'], maple: ['#4a2c26', '#25151a', '#b0714e'], bare: ['#33261e', '#0f0b0a', '#c98f4e'] }[kind];

  ctx.lineCap = 'round';
  for (const { w, p } of BOUGH) {
    const STEPS = 40;
    for (const [colour, off, share] of [[bark[1], 0.12, 1], [bark[0], 0, 0.86], [bark[2], -0.26, 0.2]]) {
      ctx.strokeStyle = colour;
      for (let i = 0; i < STEPS; i += 1) {
        const k = i / STEPS;
        const thick = w * size * (1 - k * 0.8) * (1 + 0.14 * Math.sin(i * 1.7 + w * 99));
        const [x0, y0] = bend(p, k);
        const [x1, y1] = bend(p, (i + 1) / STEPS);
        ctx.lineWidth = Math.max(0.6, thick * share);
        ctx.globalAlpha = share < 0.5 ? 0.65 : 1;
        ctx.beginPath();
        ctx.moveTo(x0 * size, y0 * size + thick * off);
        ctx.lineTo(x1 * size, y1 * size + thick * off);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;

  // blossoms and leaves sit in loose clusters with bare wood between them
  const stamp = (sprites, clusters, most, small, large) => {
    for (let i = 0; i < clusters; i += 1) {
      const line = BOUGH[i % BOUGH.length];
      const [x, y] = bend(line.p, Math.min(1, 0.26 + 0.78 * next() ** 0.8));
      const here = 1 + Math.floor(next() * most);
      for (let n = 0; n < here; n += 1) {
        const r = size * (small + next() * (large - small));
        const spread = size * 0.075;
        ctx.save();
        ctx.translate(x * size + (next() - 0.5) * spread, y * size + (next() - 0.4) * spread);
        ctx.rotate(kind === 'maple' ? Math.PI + (next() - 0.5) * 2.4 : next() * TAU);
        ctx.scale(1, 0.66 + next() * 0.34); // some are turned away
        const sprite = sprites[Math.floor(next() * sprites.length)];
        ctx.drawImage(sprite, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
        ctx.restore();
      }
    }
  };
  const px = Math.max(24, size * 0.05 * dpr);
  if (kind === 'cherry') {
    ctx.fillStyle = '#d97f98';
    for (let i = 0; i < 26; i += 1) {
      const line = BOUGH[Math.floor(next() * BOUGH.length)];
      const [x, y] = bend(line.p, 0.4 + next() * 0.6);
      ctx.beginPath();
      ctx.ellipse(x * size + (next() - 0.5) * size * 0.05, y * size + size * (0.012 + next() * 0.03), size * 0.009, size * 0.014, next(), 0, TAU);
      ctx.fill();
    }
    stamp([paintBlossom(px, true), paintBlossom(px, false), paintBlossom(px, true)], 24, 4, 0.026, 0.05);
  }
  if (kind === 'maple') stamp(['#c4381f', '#d9562a', '#a82a22', '#e08a3a', '#b8301f'].map((c) => paintMaple(px, c)), 26, 4, 0.036, 0.075);
  return { canvas, wide, high, root, hook: { x: -0.555 * size, y: 0.375 * size } };
}

/** The branch as a soft dark shape, for its shadow on the water. */
export function shadowOf({ canvas }, dpr) {
  const small = makeCanvas(canvas.width / (5 * dpr), canvas.height / (5 * dpr));
  const ctx = small.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, small.width, small.height);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, small.width, small.height);
  return small;
}

/** A chochin: a paper lantern with ribs and lacquered caps, `r` pixels to the side. Hangs from 0,0. */
export function paintLantern(r, dpr) {
  const canvas = makeCanvas(r * 3 * dpr, r * 5 * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.translate(r * 1.5, 0);
  ctx.strokeStyle = '#2a1a12';
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, r * 0.75);
  ctx.stroke();
  const top = r * 0.95;
  const tall = r * 2.5;
  const body = new Path2D();
  body.moveTo(-r * 0.56, top);
  body.bezierCurveTo(-r * 1.14, top + tall * 0.16, -r * 1.14, top + tall * 0.84, -r * 0.56, top + tall);
  body.lineTo(r * 0.56, top + tall);
  body.bezierCurveTo(r * 1.14, top + tall * 0.84, r * 1.14, top + tall * 0.16, r * 0.56, top);
  body.closePath();
  const paper = ctx.createRadialGradient(0, top + tall * 0.56, r * 0.1, 0, top + tall * 0.5, r * 1.5);
  paper.addColorStop(0, '#fff6d4');
  paper.addColorStop(0.4, '#ffd98a');
  paper.addColorStop(0.85, '#e58f3c');
  paper.addColorStop(1, '#b85f26');
  ctx.fillStyle = paper;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  ctx.strokeStyle = 'rgba(140, 66, 20, 0.36)';
  ctx.lineWidth = r * 0.035;
  for (let i = 1; i < 9; i += 1) {
    const y = top + (tall * i) / 9;
    ctx.beginPath();
    ctx.ellipse(0, y - r * 0.1, r * 1.15, r * 0.16, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#211410';
  for (const y of [top - r * 0.16, top + tall - r * 0.06]) {
    ctx.beginPath();
    ctx.roundRect(-r * 0.62, y, r * 1.24, r * 0.24, r * 0.08);
    ctx.fill();
  }
  ctx.strokeStyle = '#b8402a';
  ctx.lineWidth = r * 0.08;
  ctx.beginPath();
  ctx.moveTo(0, top + tall + r * 0.18);
  ctx.lineTo(0, top + tall + r * 0.8);
  ctx.stroke();
  return { canvas, wide: r * 3, high: r * 5, heart: top + tall * 0.5 };
}

// Stones of the bank: place and size in units of the bank's size, from its lower left corner.
const STONES = [
  [0.46, 0.02, 0.26, 0.6, 0.1], [0.86, 0.1, 0.13, 0.66, -0.2], [0.12, -0.12, 0.3, 0.7, -0.14], [0.3, -0.27, 0.15, 0.68, 0.24], [0.66, 0.05, 0.17, 0.62, 0.05], [0.01, -0.42, 0.15, 0.8, 0.3], [1.06, 0.1, 0.07, 0.7, 0], [0.42, -0.36, 0.05, 0.7, 0],
];

/**
 * Wet river stones in the lower left corner, in neutral light, and their shadow in the water. `size` is about the width of the group,
 * `raise` how far it stands above the lower edge.
 */
export function paintBank(size, dpr, raise = 0) {
  const wide = size * 1.3;
  const high = size * 0.8 + raise;
  const [canvas, dark] = [makeCanvas(wide * dpr, high * dpr), makeCanvas(wide * dpr, high * dpr)];
  const [ctx, below] = [canvas, dark].map((c) => {
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    g.translate(0, high - raise);
    return g;
  });
  const next = seeded(33);
  const stones = STONES.slice().sort((a, b) => a[1] - b[1]);
  for (const [sx, sy, sr, flat, turn] of stones) {
    const r = sr * size;
    const shape = new Path2D();
    const [p, q] = [next() * TAU, next() * TAU];
    for (let i = 0; i <= 60; i += 1) {
      const a = (i / 60) * TAU;
      const d = r * (1 + 0.05 * Math.sin(a * 2 + p) + 0.035 * Math.sin(a * 3 + q));
      shape.lineTo(Math.cos(a) * d, Math.sin(a) * d * flat);
    }
    shape.closePath();
    ctx.save();
    ctx.translate(sx * size, sy * size);
    const dim = below.createRadialGradient(sx * size + r * 0.1, sy * size + r * 0.1, r * 0.5, sx * size + r * 0.1, sy * size + r * 0.1, r * 1.35);
    dim.addColorStop(0, 'rgba(10, 20, 18, 0.6)');
    dim.addColorStop(1, 'rgba(10, 20, 18, 0)');
    below.fillStyle = dim;
    below.fillRect(sx * size - r * 1.5, sy * size - r * 1.5, r * 3, r * 3);
    ctx.rotate(turn);
    ctx.strokeStyle = 'rgba(214, 224, 212, 0.3)'; // where the water touches the stone
    ctx.lineWidth = 1.4;
    ctx.stroke(shape);
    const tone = 0.86 + next() * 0.3;
    const grey = (r0, g0, b0) => rgba([r0 * tone, g0 * tone, b0 * tone], 1);
    const body = ctx.createRadialGradient(r * 0.34, -r * flat * 0.5, r * 0.05, 0, 0, r * 1.12);
    body.addColorStop(0, grey(158, 164, 158));
    body.addColorStop(0.32, grey(104, 112, 108));
    body.addColorStop(0.8, grey(58, 66, 66));
    body.addColorStop(1, grey(36, 44, 46));
    ctx.fillStyle = body;
    ctx.fill(shape);
    ctx.clip(shape);
    for (let i = 0; i < 70; i += 1) {
      ctx.fillStyle = next() < 0.5 ? 'rgba(220, 226, 214, 0.1)' : 'rgba(10, 18, 20, 0.16)';
      ctx.beginPath();
      ctx.arc((next() * 2 - 1) * r, (next() * 2 - 1) * r * flat, r * (0.01 + next() * 0.035), 0, TAU);
      ctx.fill();
    }
    // moss on the shaded side, and the wet shine
    const moss = ctx.createRadialGradient(-r * 0.6, r * flat * 0.1, 0, -r * 0.6, r * flat * 0.1, r * 0.75);
    moss.addColorStop(0, 'rgba(112, 138, 74, 0.6)');
    moss.addColorStop(1, 'rgba(112, 138, 74, 0)');
    ctx.fillStyle = moss;
    ctx.fillRect(-r * 1.2, -r, r * 2.4, r * 2);
    ctx.translate(r * 0.32, -r * flat * 0.5);
    ctx.rotate(0.32);
    const shine = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.42);
    shine.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    shine.addColorStop(0.35, 'rgba(255, 255, 255, 0.22)');
    shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.scale(1, 0.3);
    ctx.fillStyle = shine;
    ctx.fillRect(-r * 0.5, -r * 0.5, r, r);
    ctx.restore();
  }
  return { raw: canvas, dark, wide, high };
}
