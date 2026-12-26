// Koi seen from above: how they look, how they swim and how they are painted.
//
// Each fish is a chain of points that follows its nose. A travelling wave is laid over the chain,
// and a small painted "skin" is drawn along it in thin slices, so markings bend with the body.

const TAU = Math.PI * 2;
const BODY = 32; // chain segments from nose to the root of the tail
const TAIL = 13; // further segments that carry the tail fin
const NODES = BODY + TAIL + 1;
const SKIN_OVERSAMPLE = 1.4;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (lo, hi, v) => {
  const k = clamp((v - lo) / (hi - lo), 0, 1);
  return k * k * (3 - 2 * k);
};
const wrapAngle = (a) => a - TAU * Math.round(a / TAU);
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/*
 * Artwork is painted in neutral light. A tone recolours it for the mood of the pond:
 * [red, green, blue (0–1, multiplied), then the light on top: r, g, b, and how much of it (0–1)].
 */
export function gradeSprite(raw, tone, into) {
  const canvas = into || makeCanvas(raw.width, raw.height);
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(raw, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${tone[0] * 255} ${tone[1] * 255} ${tone[2] * 255})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (tone[6] > 0) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgb(${tone[3]} ${tone[4]} ${tone[5]} / ${tone[6]})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.globalCompositeOperation = 'destination-in'; // back to the shape it had
  ctx.drawImage(raw, 0, 0);
  return canvas;
}

const gradeColour = (colour, tone) => colour.map((v, i) => Math.round(mix(v * tone[i], tone[i + 3], tone[6])));

/* ---------- varieties ---------- */

const RED = '#e2492f';
const INK = '#17181d';
const WHITE = '#f6efe4';

// marks: [along the body 0–1, sideways (body lengths), half length, half width, colour]
const VARIETIES = [
  {
    // Kohaku: white with vermilion
    size: 122, base: WHITE, fin: '#fbf3ea',
    marks: [[0.13, 0.005, 0.085, 0.055, RED], [0.38, -0.025, 0.135, 0.115, RED], [0.7, 0.012, 0.11, 0.085, RED]],
  },
  {
    // Showa: white, vermilion and black
    size: 114, base: WHITE, fin: '#e9e3dc',
    marks: [
      [0.15, 0.02, 0.09, 0.06, RED], [0.45, 0.03, 0.15, 0.09, RED], [0.8, -0.01, 0.08, 0.05, RED],
      [0.27, -0.065, 0.075, 0.05, INK], [0.57, -0.045, 0.075, 0.05, INK], [0.69, 0.045, 0.05, 0.035, INK], [0.06, -0.03, 0.035, 0.022, INK],
    ],
  },
  { size: 126, base: '#dfae58', fin: '#f2d595', metal: 1, marks: [] }, // Yamabuki: solid gold
  { size: 98, base: '#ea6f31', fin: '#f7b27f', marks: [] }, // Benigoi: orange
  { size: 118, base: '#dfe4e4', fin: '#eef3f3', metal: 1, marks: [] }, // Platinum
  { size: 108, base: '#2c323b', fin: '#66727c', flank: '#a87443', marks: [] }, // Karasu: dark, bronze flanks
  { size: 88, base: WHITE, fin: '#fbf3ea', marks: [[0.12, 0, 0.05, 0.04, RED]] }, // Tancho: one red crown
  {
    // Sanke: white and vermilion, small black accents
    size: 104, base: WHITE, fin: '#f4ece3',
    marks: [
      [0.12, -0.015, 0.075, 0.05, RED], [0.34, 0.03, 0.09, 0.075, RED], [0.62, -0.02, 0.12, 0.08, RED],
      [0.45, -0.035, 0.035, 0.026, INK], [0.53, 0.05, 0.035, 0.022, INK], [0.77, 0.012, 0.03, 0.02, INK],
    ],
  },
  {
    // Hariwake: platinum with gold
    size: 92, base: '#e6e8e3', fin: '#f1efe2', metal: 1,
    marks: [[0.14, 0.01, 0.08, 0.05, '#dba548'], [0.42, 0.025, 0.12, 0.085, '#dba548'], [0.74, -0.012, 0.09, 0.06, '#dba548']],
  },
  {
    // Kohaku, stepped pattern
    size: 80, base: WHITE, fin: '#fbf3ea',
    marks: [[0.17, -0.02, 0.07, 0.06, RED], [0.5, 0.03, 0.1, 0.08, RED], [0.84, 0, 0.06, 0.045, RED]],
  },
  {
    // Orange over white
    size: 110, base: '#f4e6d2', fin: '#fbe7d2',
    marks: [[0.12, 0, 0.12, 0.09, '#ee8238'], [0.48, -0.02, 0.17, 0.09, '#ee8238'], [0.82, 0.02, 0.07, 0.04, '#ee8238']],
  },
  { size: 76, base: '#d9b26a', fin: '#f3dcaa', metal: 1, marks: [[0.35, 0, 0.2, 0.05, '#e58a3a'], [0.7, 0.01, 0.14, 0.035, '#e58a3a']] },
];

/* ---------- body shape ---------- */

const WIDTHS = [
  [0, 0.054], [0.08, 0.069], [0.15, 0.084], [0.24, 0.1], [0.35, 0.108], [0.47, 0.103],
  [0.6, 0.085], [0.74, 0.061], [0.87, 0.038], [1, 0.025],
];

/** Half width of the body at `u` (0 nose – 1 tail root), in body lengths. */
function halfWidth(u) {
  let i = 1;
  while (i < WIDTHS.length - 1 && WIDTHS[i][0] < u) i += 1;
  const [x0, y0] = WIDTHS[i - 1];
  const [x1, y1] = WIDTHS[i];
  const [xa, ya] = WIDTHS[Math.max(0, i - 2)];
  const [xb, yb] = WIDTHS[Math.min(WIDTHS.length - 1, i + 1)];
  const d = x1 - x0;
  const m0 = ((y1 - ya) / (x1 - xa)) * d;
  const m1 = ((yb - y0) / (xb - x0)) * d;
  const k = clamp((u - x0) / d, 0, 1);
  const k2 = k * k;
  const k3 = k2 * k;
  const w = (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * y1 + (k3 - k2) * m1;
  const nose = 1 - Math.min(1, Math.max(0, u) / 0.07); // rounds off the snout
  return w * Math.sqrt(1 - nose * nose);
}

const NODE_WIDTH = Array.from({ length: BODY + 1 }, (_, i) => halfWidth(i / BODY));

/* ---------- painting the skin ---------- */

function makeNoise(seed) {
  const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const at = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = smooth(0, 1, x - xi);
    const fy = smooth(0, 1, y - yi);
    return mix(mix(hash(xi, yi), hash(xi + 1, yi), fx), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), fx), fy) * 2 - 1;
  };
  return (x, y) => at(x, y) * 0.68 + at(x * 2.3 + 9, y * 2.3 + 4) * 0.32;
}

const SCALE = 1 / 36; // scale size in body lengths

/** 0 in the middle of a scale, 1 on its free edge. Rows are staggered and overlap towards the tail. */
function scaleEdge(u, y) {
  const row = Math.floor(u / SCALE);
  for (let r = row; r <= row + 1; r += 1) {
    const cy = y / (SCALE * 1.4) + (r % 2 ? 0.5 : 0);
    const dist = Math.hypot(u / SCALE - r, (cy - Math.round(cy)) * 1.4);
    if (dist <= 1) return smooth(0.55, 1, dist);
  }
  return 0;
}

/** A straight fish, nose at the left, painted pixel by pixel so shading and markings stay organic. */
function paintSkin(variety, seed, length) {
  const pad = Math.ceil(length * 0.05);
  const half = Math.ceil(length * 0.108 + pad);
  const w = Math.ceil(length) + pad * 2;
  const h = half * 2;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const px = image.data;
  const noise = makeNoise(seed);
  const base = rgb(variety.base);
  const flank = variety.flank ? rgb(variety.flank) : null;
  const marks = variety.marks.map((m) => [...m.slice(0, 4), rgb(m[4])]);
  const metal = variety.metal ? 1 : 0;
  const water = [16, 52, 66];

  for (let ix = 0; ix < w; ix += 1) {
    const u = (ix + 0.5 - pad) / length;
    if (u < 0 || u > 1.02) continue;
    const wide = halfWidth(Math.min(1, u));
    for (let iy = 0; iy < h; iy += 1) {
      const y = (iy + 0.5 - half) / length;
      const alpha = clamp((wide - Math.abs(y)) * length + 0.5, 0, 1);
      if (alpha <= 0) continue;
      const v = clamp(y / wide, -1, 1);
      const round = Math.sqrt(1 - v * v);

      let [r, g, b] = base;
      if (flank) {
        const k = smooth(0.45, 0.95, Math.abs(v)) * 0.75;
        r = mix(r, flank[0], k);
        g = mix(g, flank[1], k);
        b = mix(b, flank[2], k);
      }
      const wobble = noise(u * 15, y * 15) * 0.95;
      for (const [mu, my, ru, rv, colour] of marks) {
        const du = (u - mu) / ru;
        const dv = (y - my) / rv;
        const k = smooth(-0.1, 0.1, 1 - du * du - dv * dv + wobble);
        if (k <= 0) continue;
        r = mix(r, colour[0], k);
        g = mix(g, colour[1], k);
        b = mix(b, colour[2], k);
      }

      // scales on the body, a smooth head, and the line of the gill cover
      const scaled = smooth(0.2, 0.28, u) * smooth(1, 0.75, Math.abs(v));
      const edge = scaleEdge(u, y) * scaled;
      const gill = Math.exp(-(((u - (0.205 - 0.045 * v * v)) / 0.006) ** 2)) * smooth(0.25, 0.6, Math.abs(v));

      let light = 0.5 + 0.54 * round ** 0.75;
      light *= 1 - edge * (flank ? -0.35 : 0.13 + metal * 0.09) - gill * 0.28;
      light *= 1 + noise(u * 8 + 40, y * 11) * 0.05;
      const along = smooth(0.04, 0.2, u) * smooth(1, 0.6, u);
      const shine = Math.exp(-(((v + 0.3) / 0.2) ** 2)) * along * (0.09 + metal * 0.13) * (1 - edge * 0.6);

      const deep = 0.05 + 0.3 * (1 - round) ** 1.4; // sides sink into the water colour
      const o = (iy * w + ix) * 4;
      px[o] = mix(r * light, water[0], deep) + shine * 225;
      px[o + 1] = mix(g * light, water[1], deep) + shine * 235;
      px[o + 2] = mix(b * light, water[2], deep) + shine * 240;
      px[o + 3] = alpha * 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  // face: eyes on the sides of the head, nostrils, barbels
  ctx.translate(pad, half);
  ctx.scale(length, length);
  ctx.lineCap = 'round';
  const eyeY = halfWidth(0.085) * 0.86;
  for (const side of [-1, 1]) {
    ctx.fillStyle = 'rgba(205, 170, 105, 0.9)';
    ctx.beginPath();
    ctx.ellipse(0.085, side * eyeY, 0.0155, 0.0105, side * 0.25, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0a0d11';
    ctx.beginPath();
    ctx.ellipse(0.085, side * (eyeY + 0.0015), 0.0115, 0.0085, side * 0.25, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(0.081, side * eyeY - 0.002, 0.003, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 20, 20, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0.04, side * 0.021, 0.005, 0.0035, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = variety.fin;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 0.006;
    ctx.beginPath();
    ctx.moveTo(0.012, side * 0.026);
    ctx.quadraticCurveTo(0, side * 0.04, 0.008, side * 0.052);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  return { canvas, pad, half, length };
}

const FIN_PATH = [
  [0.22, -0.2, 0.7, -0.44, 0.93, -0.24],
  [1.04, -0.08, 0.95, 0.16, 0.76, 0.25],
  [0.48, 0.33, 0.2, 0.12, 0, 0.04],
];

/** One side fin: a translucent fan with rays. Root at the left, leading edge up. */
function paintFin(colour, length) {
  const w = Math.ceil(length * 1.06);
  const h = Math.ceil(length);
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const [r, g, b] = rgb(colour);
  ctx.translate(0, h / 2);
  ctx.scale(length, length);

  ctx.beginPath();
  ctx.moveTo(0, -0.04);
  FIN_PATH.forEach((c) => ctx.bezierCurveTo(...c));
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, 0, 1, 0);
  fill.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.85)`);
  fill.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.45)`);
  fill.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.2)`);
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.42)`;
  ctx.lineWidth = 0.016;
  ctx.beginPath();
  for (let i = 0; i < 9; i += 1) {
    const a = mix(-0.32, 0.4, i / 8);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0.45, Math.sin(a) * 0.42 - 0.05, Math.cos(a) * 1.05, Math.sin(a) * 1.05);
  }
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.7)`;
  ctx.lineWidth = 0.022;
  ctx.beginPath();
  ctx.moveTo(0, -0.03);
  ctx.bezierCurveTo(...FIN_PATH[0]);
  ctx.stroke();
  return { canvas, w: w / length, h: h / length };
}

/* ---------- life ---------- */

function newKoi(kind, x, y, heading, scale) {
  const variety = VARIETIES[kind];
  const length = variety.size * scale;
  const f = {
    kind,
    variety,
    seed: Math.random() * 100,
    fin: rgb(variety.fin),
    x, y, heading, length,
    turn: 0,
    speed: length * 0.45,
    pace: 0.45, // body lengths per second
    paceLeft: rand(2, 5),
    phase: rand(0, TAU),
    paddle: rand(0, TAU),
    clock: rand(0, 100),
    amp: 0.6,
    spread: 0.8,
    fright: 0,
    frightX: 0,
    frightY: 0,
    leaving: false,
    hidden: false,
    target: null,
    targetLeft: 0,
    cx: new Float64Array(NODES), cy: new Float64Array(NODES), // the chain
    px: new Float64Array(NODES), py: new Float64Array(NODES), // the chain with the swimming wave
    nx: new Float64Array(NODES), ny: new Float64Array(NODES), // its normals
    skin: null,
    sideFin: null,
    toned: null, // the same sprites in the light of the current mood
  };
  const seg = length / BODY;
  for (let i = 0; i < NODES; i += 1) {
    f.cx[i] = x - Math.cos(heading) * seg * i;
    f.cy[i] = y - Math.sin(heading) * seg * i;
  }
  pose(f);
  return f;
}

/**
 * Where to swim next. `pond.likes(x, y)` says how inviting a spot is, from 0 to about 1; the owner
 * of the pond knows what covers the water.
 */
function pickSpot(pond, from) {
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < (pond.tries || 8); i += 1) {
    const x = rand(0.03, 0.97) * pond.width;
    const y = rand(0.04, 0.96) * pond.height;
    let score = pond.likes(x, y) + Math.random() * 0.5;
    for (const other of pond.koi) {
      if (other === from) continue;
      const near = 1 - Math.hypot(other.x - x, other.y - y) / (260 * pond.scale);
      if (near > 0) score -= near * 0.7;
    }
    if (from) {
      const dx = x - from.x;
      const dy = y - from.y;
      const dist = Math.hypot(dx, dy) || 1;
      score += ((dx * Math.cos(from.heading) + dy * Math.sin(from.heading)) / dist) * 0.45; // mostly ahead
      if (dist < from.length * 2) score -= 0.6;
    }
    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  }
  return best;
}

function sendAway(f, pond) {
  f.leaving = true;
  // the closest side, counting the ones behind as further away
  const c = Math.cos(f.heading);
  const s = Math.sin(f.heading);
  const back = f.length * 2.5;
  const far = f.length * 6;
  const sides = [
    [f.x + c * back, { x: -far, y: f.y + s * back }],
    [pond.width - f.x - c * back, { x: pond.width + far, y: f.y + s * back }],
    [f.y + s * back, { x: f.x + c * back, y: -far }],
    [pond.height - f.y - s * back, { x: f.x + c * back, y: pond.height + far }],
  ];
  sides.sort((a, b) => a[0] - b[0]);
  [[, f.target]] = sides;
}

/**
 * Brings the number of koi to `count`. With `inView` they appear in place, otherwise they swim in
 * and out. `pond.kinds` lists the varieties in the order in which they are used.
 */
export function setKoiCount(pond, count, inView) {
  const want = clamp(Math.round(Number(count)) || 1, 1, VARIETIES.length);
  let staying = pond.koi.filter((f) => !f.leaving);

  if (staying.length > want) {
    const extra = staying.slice(want);
    if (inView) pond.koi = staying.slice(0, want);
    else extra.forEach((f) => sendAway(f, pond));
    return;
  }

  for (const f of pond.koi) {
    if (staying.length >= want) break;
    if (!f.leaving) continue;
    f.leaving = false; // it had not gone yet: call it back
    f.target = null;
    staying = pond.koi.filter((k) => !k.leaving);
  }

  for (let entering = 0; staying.length < want; entering += 1) {
    const used = new Set(pond.koi.map((f) => f.kind));
    const kind = (pond.kinds || VARIETIES.map((_, i) => i)).find((i) => !used.has(i)) ?? Math.floor(Math.random() * VARIETIES.length);
    let f;
    if (inView) {
      const spot = pickSpot(pond, null);
      f = newKoi(kind, spot.x, spot.y, rand(0, TAU), pond.scale);
    } else {
      const wait = (60 + entering * 130) * pond.scale;
      const fromRight = Math.random() < 0.6;
      const x = fromRight ? pond.width + wait : rand(0.45, 0.9) * pond.width;
      const y = fromRight ? rand(0.25, 0.85) * pond.height : pond.height + wait;
      f = newKoi(kind, x, y, (fromRight ? Math.PI : -Math.PI / 2) + rand(-0.25, 0.25), pond.scale);
      f.pace = 0.9;
      f.paceLeft = 3;
      f.target = {
        x: fromRight ? rand(0.7, 0.85) * pond.width : x,
        y: fromRight ? y : rand(0.6, 0.8) * pond.height,
      };
      f.targetLeft = 14;
    }
    pond.koi.push(f);
    staying.push(f);
  }
}

/** Something touched the water: koi close by dart away from it. */
export function startleKoi(pond, x, y) {
  const reach = 230 * pond.scale;
  for (const f of pond.koi) {
    const mid = BODY >> 2;
    const dx = f.cx[mid] - x;
    const dy = f.cy[mid] - y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > reach) continue;
    f.fright = Math.max(f.fright, 1 - (dist / reach) * 0.6);
    f.frightX = dx / dist;
    f.frightY = dy / dist;
  }
}

function steer(f, pond, dt) {
  f.length = f.variety.size * pond.scale;
  f.clock += dt;
  const { length } = f;

  if (!f.leaving) {
    f.targetLeft -= dt;
    const out = length * 0.5;
    const strayed = f.x < -out || f.y < -out || f.x > pond.width + out || f.y > pond.height + out;
    const aim = f.target;
    const lost = aim && (aim.x < 0 || aim.y < 0 || aim.x > pond.width || aim.y > pond.height);
    const reached = aim && Math.hypot(aim.x - f.x, aim.y - f.y) < length * 1.15;
    if (!aim || lost || reached || (f.targetLeft <= 0 && !strayed)) {
      f.target = pickSpot(pond, f);
      f.targetLeft = rand(9, 18);
    }
  }

  let dx = f.target.x - f.x;
  let dy = f.target.y - f.y;
  const dist = Math.hypot(dx, dy) || 1;
  dx /= dist;
  dy /= dist;

  const mid = BODY >> 1;
  for (const other of pond.koi) {
    if (other === f) continue;
    const ax = f.cx[4] - other.cx[mid];
    const ay = f.cy[4] - other.cy[mid];
    const gap = Math.hypot(ax, ay) || 1;
    const room = (length + other.length) * 0.7;
    if (gap > room) continue;
    const push = (1 - gap / room) * 1.5;
    dx += (ax / gap) * push;
    dy += (ay / gap) * push;
  }

  const away = pond.push?.(f.x, f.y); // the owner of the pond may keep some places clear
  if (away && !f.leaving) {
    dx += away[0];
    dy += away[1];
  }

  f.fright = Math.max(0, f.fright - dt * 0.85);
  dx += f.frightX * f.fright * 3;
  dy += f.frightY * f.fright * 3;

  // past the edge the pull back into view grows with the distance
  const past = (v, end) => clamp((v < 0 ? -v : Math.min(0, end - v)) / length, -1.5, 1.5);
  const backX = f.leaving ? 0 : past(f.x, pond.width);
  const backY = f.leaving ? 0 : past(f.y, pond.height);
  dx += backX * 5;
  dy += backY * 5;

  const drift = Math.sin(f.clock * 0.55 + f.seed) * 0.3 + Math.sin(f.clock * 0.23 + f.seed * 2) * 0.25;
  const off = wrapAngle(Math.atan2(dy, dx) + drift * (f.leaving ? 0.4 : 1) - f.heading);

  // the turning circle is tied to the speed, so a koi always swims through a turn
  const tightest = f.speed / (length * mix(0.85, 0.5, Math.min(1, f.fright * 2)));
  const wanted = clamp(off * (1.1 + f.fright * 3), -tightest, tightest);
  f.turn += (wanted - f.turn) * (1 - Math.exp(-dt * (2.6 + f.fright * 6)));
  f.heading = wrapAngle(f.heading + f.turn * dt);

  f.paceLeft -= dt;
  if (f.paceLeft <= 0) {
    const burst = Math.random() < 0.2;
    f.pace = burst ? rand(1.15, 1.5) : rand(0.26, 0.58);
    f.paceLeft = burst ? rand(0.5, 0.9) : rand(3, 8);
  }
  const outside = f.leaving || backX || backY;
  const pace = Math.max(outside ? 0.85 : f.pace, f.hidden ? 0.8 : 0, f.fright * 2.4); // under a card it does not linger
  const goal = pace * length;
  const quick = goal > f.speed ? 1.8 + f.fright * 4 : 0.8;
  f.speed += (goal - f.speed) * (1 - Math.exp(-dt * quick));
  f.x += Math.cos(f.heading) * f.speed * dt;
  f.y += Math.sin(f.heading) * f.speed * dt;

  const rate = f.speed / length;
  const effort = clamp(0.36 + rate * 0.55 + Math.max(0, pace - rate) * 0.5 + Math.abs(f.turn) * 0.2, 0.4, 1.25);
  f.amp += (effort - f.amp) * (1 - Math.exp(-dt * 2.5));
  f.phase += dt * TAU * (0.42 + rate * 0.95);
  f.paddle += dt * TAU * (0.3 + rate * 0.3);
  const open = clamp(1.05 - rate * 0.45, 0.3, 1); // fins fold back at speed
  f.spread += (open - f.spread) * (1 - Math.exp(-dt * 3));
}

/** Pulls the chain along behind the nose, then adds the swimming wave. */
function pose(f) {
  const { cx, cy, px, py, nx, ny } = f;
  const seg = f.length / BODY;
  cx[0] = f.x;
  cy[0] = f.y;
  for (let i = 1; i < NODES; i += 1) {
    const dx = cx[i] - cx[i - 1];
    const dy = cy[i] - cy[i - 1];
    const k = seg / (Math.hypot(dx, dy) || 1);
    cx[i] = cx[i - 1] + dx * k;
    cy[i] = cy[i - 1] + dy * k;
  }
  for (let i = 0; i < NODES; i += 1) {
    const a = Math.max(0, i - 1);
    const b = Math.min(NODES - 1, i + 1);
    const dx = cx[b] - cx[a];
    const dy = cy[b] - cy[a];
    const d = Math.hypot(dx, dy) || 1;
    const t = i / BODY;
    const swing = t < 1 ? 0.02 - 0.0825 * t + 0.1625 * t * t : 0.1 + (t - 1) * 0.11;
    const wave = f.length * f.amp * swing * Math.sin(f.phase - t * 5.4);
    px[i] = cx[i] - (dy / d) * wave;
    py[i] = cy[i] + (dx / d) * wave;
  }
  for (let i = 0; i < NODES; i += 1) {
    const a = Math.max(0, i - 1);
    const b = Math.min(NODES - 1, i + 1);
    const dx = px[b] - px[a];
    const dy = py[b] - py[a];
    const d = Math.hypot(dx, dy) || 1;
    nx[i] = -dy / d;
    ny[i] = dx / d;
  }
}

export function stepKoi(pond, dt) {
  for (const f of pond.koi) {
    steer(f, pond, dt);
    pose(f);
  }
  pond.koi = pond.koi.filter((f) => {
    if (!f.leaving) return true;
    const m = f.length * 0.4;
    const gone = (i) => f.px[i] < -m || f.py[i] < -m || f.px[i] > pond.width + m || f.py[i] > pond.height + m;
    return !(gone(0) && gone(BODY) && gone(NODES - 1));
  });
}

/** Moves a whole fish without bending it. Only used for the still picture. */
export function shiftKoi(f, x, y, scale) {
  const grow = (f.variety.size * scale) / f.length;
  const ox = f.x;
  const oy = f.y;
  for (let i = 0; i < NODES; i += 1) {
    f.cx[i] = x + (f.cx[i] - ox) * grow;
    f.cy[i] = y + (f.cy[i] - oy) * grow;
  }
  f.x = x;
  f.y = y;
  f.length *= grow;
  pose(f);
}

/* ---------- drawing ---------- */

/** Paints the fish's sprites when they are missing or far from the size on screen. Returns true if it did. */
export function prepareKoi(f, dpr) {
  const want = f.length * dpr * SKIN_OVERSAMPLE;
  if (f.skin && Math.abs(f.skin.length / want - 1) < 0.12) return false;
  f.skin = paintSkin(f.variety, f.kind * 7.3 + 1, want);
  f.sideFin = paintFin(f.variety.fin, want * 0.24);
  f.toned = null;
  return true;
}

/** Puts a prepared fish into the light of the pond. */
export function toneKoi(f, tone) {
  f.toned = {
    skin: gradeSprite(f.skin.canvas, tone, f.toned?.skin),
    sideFin: gradeSprite(f.sideFin.canvas, tone, f.toned?.sideFin),
    fin: gradeColour(f.fin, tone),
  };
}

/** The outline of the body; `grow` makes it fatter or thinner. */
function traceBody(ctx, f, grow) {
  const { px, py, nx, ny } = f;
  const length = f.length * grow;
  ctx.moveTo(px[0], py[0]);
  for (let i = 1; i <= BODY; i += 1) ctx.lineTo(px[i] + nx[i] * NODE_WIDTH[i] * length, py[i] + ny[i] * NODE_WIDTH[i] * length);
  for (let i = BODY; i > 0; i -= 1) ctx.lineTo(px[i] - nx[i] * NODE_WIDTH[i] * length, py[i] - ny[i] * NODE_WIDTH[i] * length);
  ctx.closePath();
}

const tailReach = (f, side, k) =>
  f.length * (0.02 + 0.15 * k ** 1.2 * (0.86 + 0.2 * Math.sin(f.phase - 6.4 + side * 0.9)));

function traceTail(ctx, f) {
  const { px, py, nx, ny } = f;
  const root = BODY - 1;
  const end = NODES - 1;
  const notch = BODY + 6;
  ctx.moveTo(px[root], py[root]);
  for (const side of [1, -1]) {
    for (let i = BODY; i < end; i += 1) {
      const d = side * tailReach(f, side, (i - BODY) / TAIL);
      ctx.lineTo(px[i] + nx[i] * d, py[i] + ny[i] * d);
    }
    // rounded tip, then the hollow edge back to the fork
    const tip = side * tailReach(f, side, 1);
    const inner = tip * 0.42;
    ctx.quadraticCurveTo(px[end] + nx[end] * tip * 1.04, py[end] + ny[end] * tip * 1.04, px[end] + nx[end] * tip * 0.86, py[end] + ny[end] * tip * 0.86);
    ctx.quadraticCurveTo(px[end - 2] + nx[end - 2] * inner, py[end - 2] + ny[end - 2] * inner, px[notch], py[notch]);
    if (side === 1) ctx.lineTo(px[root], py[root]);
  }
  ctx.closePath();
}

function traceTailRays(ctx, f) {
  const { px, py, nx, ny } = f;
  const mid = BODY + 6;
  const end = NODES - 1;
  for (const side of [1, -1]) {
    for (let r = 0; r < 5; r += 1) {
      const k = 0.2 + r * 0.17;
      const last = Math.round(mix(mid + 1, end, Math.min(1, k * 1.1)));
      const bend = side * tailReach(f, side, 0.45) * k;
      const tip = side * tailReach(f, side, (last - BODY) / TAIL) * k;
      ctx.moveTo(px[BODY], py[BODY]);
      ctx.quadraticCurveTo(
        px[mid - 1] + nx[mid - 1] * bend, py[mid - 1] + ny[mid - 1] * bend,
        px[last] + nx[last] * tip, py[last] + ny[last] * tip
      );
    }
  }
}

function drawSideFin(ctx, f, dpr, node, side, angle, size, squash) {
  const { px, py, nx, ny, sideFin } = f;
  const bx = ny[node]; // towards the tail
  const by = -nx[node];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const ax = bx * c + nx[node] * side * s;
  const ay = by * c + ny[node] * side * s;
  const vx = (bx * s - nx[node] * side * c) * squash;
  const vy = (by * s - ny[node] * side * c) * squash;
  const root = side * NODE_WIDTH[node] * f.length * 0.8;
  ctx.setTransform(ax * dpr, ay * dpr, vx * dpr, vy * dpr, (px[node] + nx[node] * root) * dpr, (py[node] + ny[node] * root) * dpr);
  const w = sideFin.w * size;
  const h = sideFin.h * size;
  ctx.drawImage(f.toned.sideFin, 0, -h / 2, w, h);
}

/**
 * Shadow on the pond floor: the same outline filled a few times, from wide to narrow.
 * `soft` 1 is moonlight, 0 is hard sunlight; `dark` scales its strength.
 */
export function drawKoiShadow(ctx, f, dpr, scale, [r, g, b], dark, soft) {
  ctx.setTransform(dpr, 0, 0, dpr, -14 * scale * dpr, 24 * scale * dpr);
  ctx.fillStyle = `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${0.11 * dark})`;
  for (const grow of [0.5, 0.25, 0, -0.25, -0.5]) {
    ctx.beginPath();
    traceBody(ctx, f, 1.04 + grow * soft);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(${r | 0}, ${g | 0}, ${b | 0}, ${0.2 * dark})`;
  ctx.beginPath();
  traceTail(ctx, f);
  ctx.fill();
}

export function drawKoi(ctx, f, dpr) {
  const { px, py, nx, ny, length, skin } = f;
  const [r, g, b] = f.toned.fin;
  const tint = (a) => `rgba(${r}, ${g}, ${b}, ${a})`;

  // fins under the body: the front pair paddles, the small rear pair trails
  const stroke = Math.sin(f.paddle);
  const lean = clamp(f.turn * 0.35, -0.3, 0.3);
  const front = Math.round(BODY * 0.23);
  const rear = Math.round(BODY * 0.54);
  for (const side of [1, -1]) {
    const beat = Math.sin(f.paddle + side * 0.5);
    drawSideFin(ctx, f, dpr, rear, side, 0.42 + 0.08 * stroke, length * 0.135, 0.8);
    drawSideFin(ctx, f, dpr, front, side, 0.35 + 0.62 * f.spread + 0.2 * beat - side * lean, length * 0.235, 0.86 + 0.14 * beat);
  }

  // tail
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const end = NODES - 1;
  const veil = ctx.createLinearGradient(px[BODY - 1], py[BODY - 1], px[end], py[end]);
  veil.addColorStop(0, tint(0.88));
  veil.addColorStop(0.4, tint(0.5));
  veil.addColorStop(1, tint(0.16));
  ctx.fillStyle = veil;
  ctx.beginPath();
  traceTail(ctx, f);
  ctx.fill();
  ctx.strokeStyle = veil;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(0.5, length * 0.0055);
  ctx.beginPath();
  traceTailRays(ctx, f);
  ctx.stroke();

  // body: slices of the skin laid along the spine, each overlapping the next a little
  const seg = length / BODY;
  const cut = skin.length / BODY;
  const lap = 0.4;
  const h = (skin.half * 2 * length) / skin.length;
  for (let i = 0; i < BODY; i += 1) {
    const dx = px[i + 1] - px[i];
    const dy = py[i + 1] - py[i];
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;
    const lead = i === 0 ? skin.pad / cut : 0; // the first slice also carries the barbels
    ctx.setTransform(ux * dpr, uy * dpr, -uy * dpr, ux * dpr, px[i] * dpr, py[i] * dpr);
    ctx.drawImage(
      f.toned.skin,
      skin.pad + (i - lead) * cut, 0, (1 + lead + lap) * cut, skin.half * 2,
      -lead * seg, -h / 2, (1 + lead + lap) * seg, h
    );
  }

  // dorsal fin: a thin sail along the back that sways as the body bends
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const from = Math.round(BODY * 0.34);
  const to = Math.round(BODY * 0.68);
  const sway = length * (0.026 * Math.sin(f.phase - 3.4) - clamp(f.turn, -1, 1) * 0.012);
  ctx.beginPath();
  ctx.moveTo(px[from], py[from]);
  for (let i = from + 1; i <= to; i += 1) {
    const k = (i - from) / (to - from);
    const d = sway * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.62);
    ctx.lineTo(px[i] + nx[i] * d, py[i] + ny[i] * d);
  }
  for (let i = to; i >= from; i -= 1) ctx.lineTo(px[i], py[i]);
  ctx.fillStyle = tint(0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px[from], py[from]);
  for (let i = from + 1; i <= to; i += 1) ctx.lineTo(px[i], py[i]);
  ctx.strokeStyle = 'rgba(20, 24, 30, 0.3)';
  ctx.lineWidth = Math.max(0.6, length * 0.007);
  ctx.stroke();
}
