import { SHOWS } from '../../../lib/crackers.js';

/*
 * The shells, as a Japanese firework maker would name them, and the order they go up in.
 * Colours are light, not paint: linear red, green and blue. Lengths are parts of the shell's radius.
 */
const GOLD = [1, 0.5, 0.13];
const BROCADE = [1, 0.62, 0.24];
const SILVER = [1, 0.84, 0.66];
const VERMILION = [1, 0.085, 0.012];
const CRIMSON = [1, 0.03, 0.06];
const SAKURA = [1, 0.27, 0.4];
const INDIGO = [0.13, 0.24, 1];
const JADE = [0.08, 0.8, 0.36];

// what trails are made of, from hot to cold
const CHARCOAL = [[1, 0.72, 0.38], [1, 0.42, 0.09], [0.62, 0.09, 0.012]];
const TITANIUM = [[1, 0.93, 0.82], [0.9, 0.68, 0.44], [0.5, 0.2, 0.07]];
const KAMURO = [[1, 0.8, 0.5], [1, 0.52, 0.16], [0.8, 0.2, 0.03]];

const SPHERE = 0;
const RING = 1;
const COMET = 2;
const SPRAY = 3;
const FLOWERS = 4;
const CROSS = 5;

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const seed = () => 1 + Math.floor(Math.random() * 1e6);

/** A rotation (columns first) by three angles. */
function turned(a, b, c) {
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return [
    cb * cc, cb * sc, -sb,
    sa * sb * cc - ca * sc, sa * sb * sc + ca * cc, sa * cb,
    ca * sb * cc + sa * sc, ca * sb * sc - sa * cc, ca * cb,
  ];
}

const PLAIN = {
  shape: SPHERE,
  split: 0, // stars per small flower
  count: 200,
  size: 1,
  drag: 40,
  burn: 1.5,
  burnUneven: 0.1,
  grow: 0, // seconds to reach the full radius; the burn time when left out
  fall: 0.12,
  soon: 1.4,
  uneven: 0.035,
  jitter: 0.32,
  wind: 0.02,
  sag: 0.05,
  tail: 0.6,
  late: 0.02,
  flower: [0, 0, 0, 10],
  colours: [SILVER, SILVER, SILVER],
  change: [9, 9],
  sparks: CHARCOAL,
  trail: [1, 1.5, 2.2, 0.8], // brightness, width at the star, width at the end, hollow heart
  tint: 0,
  steps: 32,
  grain: [60, 1.6, 0.7, 24],
  shed: 0,
  glitter: [2, 0.6, 5, 0.9], // brightness, seconds, spread, size
  strobe: [40, 3, 0.05],
  head: [5, 2.2, 0.25], // brightness, size, flicker
  gain: 1,
};

/** Turns a description into the numbers the painter wants, for a shell of radius `r` at x, y. */
function layer(make, { x, y, r }, open) {
  const l = { ...PLAIN, ...make };
  const k = clamp(r / 300, 0.55, 1.25);
  const radius = r * l.size;
  const flower = [l.flower[0], l.flower[1], l.flower[2] * r, l.flower[3]];
  return {
    ...l,
    x,
    y,
    radius,
    flower,
    from: l.from ?? [0, 0, 0],
    turn: l.turn ?? turned(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28)),
    seed: seed(),
    grow: l.grow || l.burn,
    fall: l.fall * r,
    sag: l.sag * r,
    wind: l.wind * r,
    trail: [l.trail[0], l.trail[1] * k, l.trail[2] * k, l.trail[3]],
    glitter: [l.glitter[0], l.glitter[1], l.glitter[2] * k, l.glitter[3] * Math.max(0.75, k)],
    head: [l.head[0], l.head[1] * k, l.head[2]],
    start: open,
    end: open + l.burn + l.late + flower[0] + flower[1] + Math.max(l.tail * 1.2, l.shed ? l.glitter[1] * 1.7 : 0),
  };
}

// ---- the shells ------------------------------------------------------------------------------------

/** Chrysanthemum: dense golden trails whose tips turn into a colour. */
const kiku = (tip, last = tip, n = 600, sparks = CHARCOAL) => ({
  flash: BROCADE,
  layers: [
    {
      count: n, burn: 1.4, tail: 0.85, colours: [BROCADE, tip, last], change: [0.24, 0.8], tint: 0.82, sparks,
      trail: [2.2, 1.25, 2.2, 0.8], uneven: 0.055, shed: 14, glitter: [2.6, 0.6, 9, 0.85], head: [5, 1.55, 0.35],
    },
    { count: 70, size: 0.42, burn: 1.0, tail: 0.5, colours: [SILVER, last, last], change: [0.3, 9], tint: 0.4, trail: [0.9, 1.3, 2, 0.8], head: [5, 2, 0.2] },
  ],
});

/** Peony: only glowing points, no trails. */
const botan = (outside, inside) => ({
  flash: outside,
  layers: [
    { count: 260, burn: 1.5, burnUneven: 0.05, tail: 0.16, uneven: 0.02, colours: [SILVER, outside, outside], change: [0.12, 9], tint: 1, trail: [1.6, 2.4, 1.2, 0.3], grain: [30, 1, 0, 0], steps: 10, head: [9, 3.6, 0.08] },
    { count: 90, size: 0.5, burn: 1.35, burnUneven: 0.05, tail: 0.14, uneven: 0.02, colours: [SILVER, inside, inside], change: [0.12, 9], tint: 1, trail: [1.4, 2.2, 1.2, 0.3], grain: [30, 1, 0, 0], steps: 10, head: [8, 3.2, 0.08] },
  ],
});

/** Chrysanthemum with a contrasting heart in two layers. */
const yaeshin = (outside, middle, heart) => ({
  flash: BROCADE,
  layers: [
    { count: 500, uneven: 0.05, burn: 1.4, tail: 0.75, colours: [BROCADE, outside, outside], change: [0.36, 9], tint: 0.72, trail: [2, 1.2, 2.1, 0.85], shed: 12, glitter: [2.5, 0.55, 8, 0.85], head: [5, 1.6, 0.35] },
    { count: 110, size: 0.62, burn: 1.35, tail: 0.2, uneven: 0.02, colours: [SILVER, middle, middle], change: [0.14, 9], tint: 1, trail: [1.2, 1.8, 1.2, 0.4], grain: [30, 1, 0, 0], steps: 12, head: [7, 2.9, 0.1] },
    { count: 46, size: 0.32, burn: 1.2, tail: 0.18, uneven: 0.02, colours: [SILVER, heart, heart], change: [0.14, 9], tint: 1, trail: [1.2, 1.8, 1.2, 0.4], grain: [30, 1, 0, 0], steps: 12, head: [7, 2.8, 0.1] },
  ],
});

/** A thousand small flowers that open a moment after the shell. */
const senrin = (one, two) => {
  const spin = turned(rand(0, 6), rand(0, 6), rand(0, 6));
  const flowers = (colour, n, open) => ({
    shape: FLOWERS, split: 22, count: 22 * n, size: 0.86, grow: 1.1, burn: 0.72, burnUneven: 0.12, tail: 0.32, fall: 0.1,
    flower: [open, 0.14, 0.23, 9], colours: [SILVER, colour, colour], change: [0.1, 9], tint: 0.85,
    trail: [1.5, 1.2, 1.4, 0.4], grain: [50, 1.2, 0.4, 12], steps: 14, head: [5.5, 1.9, 0.15],
  });
  return {
    flash: one,
    layers: [
      { count: 52, size: 0.86, grow: 1.1, burn: 0.5, tail: 0.5, turn: spin, colours: [BROCADE, BROCADE, BROCADE], trail: [0.8, 1.2, 2, 0.8], head: [3, 1.8, 0.2] },
      flowers(one, 28, 0.36),
      flowers(two, 24, 0.52),
    ],
  };
};

/** Brocade crown: a golden willow that hangs in the air and glitters all the way down. */
const kamuro = ({ burn = 3, n = 230, fall = 0.42, tail = 1.7, tip = BROCADE, shed = 34 } = {}) => ({
  flash: BROCADE,
  layers: [
    {
      count: n, drag: 24, burn, burnUneven: 0.3, grow: burn * 0.62, tail, fall, soon: 1.1, uneven: 0.09, sag: 0.1, wind: 0.012,
      colours: [BROCADE, GOLD, tip], change: [0.5, burn * 0.7], sparks: KAMURO, tint: 0.05,
      trail: [1.25, 1.5, 3.4, 0.7], grain: [46, 2.4, 0.9, 20], steps: 56,
      shed, glitter: [3.4, 1.05, 11, 0.95], strobe: [34, 6, 0.06], head: [4.4, 1.9, 0.4],
    },
  ],
});

/** Stars that split into crosses. */
const crossette = (colour) => {
  const turn = turned(rand(0, 6), rand(0, 6), rand(0, 6));
  return {
    flash: colour,
    layers: [
      { count: 24, size: 0.62, grow: 0.8, burn: 0.6, tail: 0.5, turn, colours: [SILVER, colour, colour], change: [0.2, 9], tint: 0.4, trail: [1.8, 1.8, 2.6, 0.6], shed: 14, head: [7, 2.6, 0.2] },
    ].concat({
      shape: CROSS, split: 4, count: 96, size: 0.62, grow: 0.8, burn: 0.85, tail: 0.5, turn, flower: [0.58, 0.04, 0.42, 8], colours: [SILVER, colour, colour], change: [0.12, 9], tint: 0.45,
      trail: [1.9, 1.7, 2.4, 0.4], shed: 12, glitter: [2.4, 0.5, 6, 0.9], head: [7, 2.4, 0.2],
    }),
  };
};

/** A tilted ring around a small peony. */
const ring = (colour, heart) => ({
  flash: colour,
  layers: [
    { shape: RING, count: 54, burn: 1.35, tail: 0.3, uneven: 0.012, jitter: 0.15, turn: turned(rand(0.9, 1.25) * (Math.random() < 0.5 ? 1 : -1), rand(-0.5, 0.5), 0), colours: [SILVER, colour, colour], change: [0.12, 9], tint: 0.9, trail: [1.8, 2, 1.6, 0.3], steps: 14, head: [8, 3.2, 0.1] },
    { count: 120, size: 0.6, burn: 1.25, tail: 0.5, colours: [SILVER, heart, heart], change: [0.25, 9], tint: 0.4, trail: [1.2, 1.4, 2.2, 0.8], shed: 6, head: [6, 2.4, 0.15] },
  ],
});

// ---- what else is seen --------------------------------------------------------------------------------

/** The comet that carries a shell up, shedding sparks. */
const comet = (from, to, span, bend, r, strong = 1) =>
  layer({
    shape: COMET, count: 1, burn: span, burnUneven: 0, late: 0, tail: 0.42, from: [from.x, from.y, bend], sag: 0.07, wind: 0, colours: [SILVER, BROCADE, BROCADE], change: [span * 0.5, 9],
    sparks: KAMURO, trail: [3.4 * strong, 2.4, 5.5, 0], grain: [150, 1.8, 0.75, 30], steps: 60, tint: 0,
    shed: 260, glitter: [3.4 * strong, 0.5, 15, 1], strobe: [46, 4, 0], head: [12 * strong, 3.6, 0.3],
  }, { x: to.x, y: to.y, r });

const sparksAt = ({ x, y }) =>
  layer({
    shape: SPRAY, count: 30, burn: 0.5, burnUneven: 0.5, drag: 7, tail: 0.24, fall: 1.1, soon: 2.4, late: 0.1, colours: [SILVER, BROCADE, GOLD], change: [0.12, 0.3],
    sparks: KAMURO, trail: [2.4, 1.7, 1.6, 0.2], tint: 0.1, steps: 14, shed: 9, glitter: [3.6, 0.42, 12, 1.05], strobe: [40, 5, 0.2], head: [5, 1.8, 0.4],
  }, { x, y, r: 105 }, 0);

let last = -1;
const TASK_DESIGNS = [
  { main: () => kiku(VERMILION, CRIMSON), side: [() => botan(SAKURA, SILVER), () => kiku(BROCADE, SILVER, 130)] },
  { main: () => yaeshin(CRIMSON, INDIGO, SILVER), side: [() => botan(INDIGO, SILVER), () => kiku(SILVER, SILVER, 130)] },
  { main: () => senrin(SAKURA, SILVER), side: [() => kiku(SAKURA, SAKURA, 130), () => botan(CRIMSON, BROCADE)] },
  { main: () => kamuro({ burn: 1.6, n: 380, fall: 0.36, tail: 0.95, tip: VERMILION, shed: 24 }), side: [() => botan(VERMILION, SILVER), () => botan(JADE, SILVER)] },
  { main: () => kiku(INDIGO, SILVER, 600, TITANIUM), side: [() => ring(SAKURA, SILVER), () => botan(INDIGO, SAKURA)] },
  { main: () => yaeshin(JADE, SAKURA, BROCADE), side: [() => kiku(BROCADE, VERMILION, 130), () => botan(SAKURA, BROCADE)] },
];
export const DESIGNS = TASK_DESIGNS.length;

/** A different shell every time. */
function nextDesign() {
  let i = Math.floor(Math.random() * DESIGNS);
  if (i === last) i = (i + 1) % DESIGNS;
  last = i;
  return i;
}

/** Puts a shell with its comet, flash and smoke into the show. */
function fire(show, shell, at, time, from, bend, strong) {
  if (from) {
    const c = comet(from, at, time.open - time.launch, bend, at.r, strong);
    show.layers.push({ ...c, start: time.launch, end: time.launch + (time.open - time.launch) + 0.9 });
  }
  shell.layers.forEach((l) => show.layers.push(layer(l, at, time.open)));
  show.puffs.push({ at: time.open, x: at.x, y: at.y, radius: at.r, colour: shell.flash, power: time.power });
}

/** The same shell with a shorter breath, for the small ones at the side. */
const quick = (shell) => ({ ...shell, layers: shell.layers.map((l) => ({ ...l, burn: l.burn * 0.78, tail: l.tail * 0.8, change: [l.change[0] * 0.78, l.change[1] * 0.78] })) });

function taskShow({ x, y }, w, h, design = nextDesign()) {
  const { shells, end } = SHOWS.task;
  const tall = h > w * 1.1;
  const r = tall ? Math.min(w * 0.44, h * 0.27) : Math.min(h * 0.345, w * 0.4);
  const main = { x: w * 0.5 + clamp((x / w - 0.5) * 0.16, -0.06, 0.06) * w * (tall ? 0.2 : 1), y: tall ? h * 0.33 : Math.max(h * 0.4, r * 1.12), r };
  const side = tall
    ? [{ x: w * 0.25, y: h * 0.62, r: r * 0.46 }, { x: w * 0.76, y: h * 0.67, r: r * 0.38 }]
    : [{ x: main.x - Math.min(r * 1.45, w * 0.33), y: h * 0.5, r: r * 0.44 }, { x: main.x + Math.min(r * 1.5, w * 0.34), y: h * 0.33, r: r * 0.36 }];
  const show = { layers: [sparksAt({ x, y })], puffs: [], end, night: [0.72, 0.1, main.x, main.y], sky: ['#1c2440', '#3b4870'], pond: [h * (tall ? 0.1 : 0.13), 0.7] };
  const { main: big, side: small } = TASK_DESIGNS[design];
  const bend = clamp((main.x - x) / w, -1, 1) * -0.14 + (Math.random() < 0.5 ? -0.05 : 0.05);
  fire(show, big(), main, shells[0], { x, y }, bend, 1);
  side.forEach((at, i) => fire(show, quick(small[i]()), at, shells[i + 1], { x: at.x + rand(-0.04, 0.04) * w, y: h + 12 }, rand(-0.06, 0.06), 0.45));
  return show;
}

function grandShow({ x, y }, w, h) {
  const { shells, end } = SHOWS.grand;
  const tall = h > w * 1.1;
  const u = tall ? Math.min(w * 0.44, h * 0.25) : Math.min(h * 0.34, w * 0.27);
  const spot = (px, py, size) => {
    const r = u * size;
    return { x: clamp(w * px, r * 1.08 + 4, w - r * 1.08 - 4), y: Math.max(h * py, r * 1.12 + 6), r };
  };
  const plan = tall
    ? [[0.3, 0.26, 0.72], [0.7, 0.42, 0.72], [0.24, 0.55, 0.46], [0.72, 0.5, 0.5], [0.34, 0.36, 0.6], [0.74, 0.24, 0.52], [0.42, 0.2, 0.78], [0.5, 0.25, 1], [0.3, 0.44, 0.74], [0.72, 0.36, 0.74]]
    : [[0.27, 0.36, 0.86], [0.73, 0.33, 0.86], [0.12, 0.5, 0.5], [0.31, 0.38, 0.56], [0.5, 0.3, 0.68], [0.7, 0.4, 0.56], [0.87, 0.3, 0.72], [0.5, 0.36, 1.04], [0.2, 0.38, 0.92], [0.8, 0.38, 0.92]];
  const crown = { burn: 3.5, tail: 2, fall: tall ? 0.85 : 0.46 };
  const kinds = [
    kiku(VERMILION, CRIMSON, 460), kiku(SILVER, INDIGO, 460, TITANIUM),
    botan(SAKURA, SILVER), crossette(BROCADE), yaeshin(CRIMSON, JADE, SILVER), ring(INDIGO, SAKURA), senrin(SAKURA, BROCADE),
    kamuro({ ...crown, n: 400 }), kamuro({ ...crown, burn: 3.2, n: 300 }), kamuro({ ...crown, burn: 2.9, n: 300 }),
  ];
  const show = { layers: [sparksAt({ x, y })], puffs: [], end, night: [0.8, 0.5, w / 2, h * 0.4], sky: ['#141a2d', '#1d2540'], pond: [h * (tall ? 0.11 : 0.15), 1] };
  shells.forEach((time, i) => {
    const at = spot(...plan[i]);
    const from = i ? { x: at.x + (w / 2 - at.x) * 0.22 + rand(-0.02, 0.02) * w, y: h + 12 } : { x, y };
    fire(show, kinds[i], at, time, from, rand(-0.07, 0.07), i === 0 || i === 7 ? 0.9 : 0.5);
  });
  return show;
}

/** Everything that will be seen after a press at `point` in a window of w by h. */
export function createShow(point, w, h, grand, design) {
  return grand ? grandShow(point, w, h) : taskShow(point, w, h, design);
}

const smooth = (a, b, v) => {
  const u = clamp((v - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/** How dark the page is at a moment: quickly down, and up again with the last embers. */
export const darkness = (show, t) => smooth(0, 0.38, t) * (1 - smooth(show.end - 0.85, show.end, t));

/** Smoke and flashes at a moment. */
export function puffsAt(show, t) {
  return show.puffs.filter((p) => t > p.at && t < p.at + 5).map((p) => {
    const age = t - p.at;
    const flash = 1.5 * (0.35 + 0.65 * p.power) * smooth(0, 0.03, age) * Math.exp(-age * 6.5);
    return {
      x: p.x + age * 9,
      y: p.y - age * 3,
      radius: p.radius * (0.55 + 0.4 * (1 - Math.exp(-age * 1.8)) + age * 0.03),
      thick: 1.5 * smooth(0, 0.35, age) * Math.exp(-age * 0.45),
      flash: p.colour.map((c) => (0.35 + 0.65 * c) * flash),
      reach: p.radius,
    };
  });
}

export const INK = [0.012, 0.018, 0.042];

/**
 * Night falling on the page itself: a sheet laid over it with `mix-blend-mode: multiply`. White paper turns
 * the blue of moonlight instead of grey, and pages that are black already stay black.
 */
export const veil = ({ night: [, , x, y], sky }) =>
  `radial-gradient(ellipse 75vmax 62vmax at ${Math.round(x)}px ${Math.round(y)}px, ${sky[0]}, ${sky[1]})`;
