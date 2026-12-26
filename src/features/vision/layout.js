/**
 * Where cards sit. A place is { x, y, w }: the centre and width as parts of the board's width, so it
 * holds at any size. Wide and narrow boards keep their own places; a card that has none yet for the
 * current one gets the first free spot. A box is the same thing in pixels, plus height and tilt.
 */
const NARROW = 600;
const EDGE = 10; // space kept between a card and the board's edge
const GAP = 12;
const TAPE = 10; // tape sticks out above a card
const TOP = 26; // room for the tape of the first row
const MAX_TILT = 30;
const MIN_WIDTH = 124;

const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
export const clampTilt = (deg) => clamp(deg, -MAX_TILT, MAX_TILT);

/** Scale of a board. Tablets get a taller board and slightly bigger cards than their width alone gives. */
export function scaleOf(width) {
  if (width < NARROW) return { mode: 'narrow', width, down: width, across: width, height: width * 1.5, maxWidth: width * 0.92 };
  const squeeze = clamp((1000 - width) / 400, 0, 1);
  const down = width * (1 + 0.5 * squeeze);
  return { mode: 'wide', width, down, across: width * (1 + 0.25 * squeeze), height: down * 0.62, maxWidth: width * 0.46 };
}

export const toPlace = (box, scale) => ({ x: box.x / scale.width, y: box.y / scale.down, w: box.w / scale.across });
export const clampWidth = (w, scale) => clamp(w, MIN_WIDTH, scale.maxWidth);

/** Width of a new card, in the units of a place. */
export function defaultWidth(card, mode) {
  if (mode === 'narrow') return card.kind === 'photo' ? 0.43 : 0.42;
  if (card.kind === 'words') return 0.2;
  return card.ratio > 1 ? 0.26 : 0.19;
}

/** Half the width and height a tilted box takes up. */
function reach({ w, h, tilt }) {
  const a = (Math.abs(tilt) * Math.PI) / 180;
  return { x: (w * Math.cos(a) + h * Math.sin(a)) / 2, y: (w * Math.sin(a) + h * Math.cos(a)) / 2 };
}

/** The same box, moved so that all of it is on the board. */
export function keepInside(box, width, height) {
  const r = reach(box);
  return { ...box, x: clamp(box.x, r.x + EDGE, width - r.x - EDGE), y: clamp(box.y, r.y + EDGE, height - r.y - EDGE) };
}

function overlap(a, b) {
  const x = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2) + GAP;
  const y = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2) + GAP + TAPE;
  return x > 0 && y > 0 ? x * y : 0;
}

/** First free spot from the top; else one that covers little; else a new row at the bottom. */
function findSpot(size, taken, scale) {
  const r = reach(size);
  const left = r.x + EDGE;
  const right = scale.width - r.x - EDGE;
  const columns = scale.mode === 'narrow' ? 2 : 14;
  const lowest = Math.max(TOP, ...taken.map((b) => b.y + reach(b).y));
  let best = null;
  for (let y = TOP + r.y; y <= lowest + GAP + TAPE + r.y + 8; y += 8) {
    for (let i = 0; i < columns; i += 1) {
      const box = { ...size, x: left + ((right - left) * i) / (columns - 1), y };
      const covered = taken.reduce((sum, b) => sum + overlap(box, b), 0);
      const fits = y + r.y + EDGE <= scale.height;
      if (!covered && (fits || scale.mode === 'narrow')) return box;
      if (fits && (!best || covered < best.covered)) best = { box, covered };
    }
  }
  if (best && best.covered < size.w * size.h * 0.3) return best.box;
  return { ...size, x: scale.width / 2, y: lowest + GAP + TAPE + r.y };
}

const readingOrder = (a, b) => (a.wide?.y ?? 9) - (b.wide?.y ?? 9) || (a.wide?.x ?? 0) - (b.wide?.x ?? 0);

/** Boxes for all cards and the height of the board. `heights` holds the measured height per card id. */
export function layoutCards(cards, heights, scale) {
  const { mode, width } = scale;
  const sizeOf = (card) => {
    const w = clampWidth((card[mode]?.w ?? defaultWidth(card, mode)) * scale.across, scale);
    return { w, h: heights[card.id] ?? w, tilt: card.tilt };
  };
  const boxes = new Map();
  cards.filter((c) => c[mode]).forEach((c) => boxes.set(c.id, { ...sizeOf(c), x: c[mode].x * width, y: c[mode].y * scale.down }));
  cards
    .filter((c) => !c[mode])
    .sort(readingOrder)
    .forEach((c) => boxes.set(c.id, findSpot(sizeOf(c), [...boxes.values()], scale)));

  const height = Math.round(Math.max(scale.height, ...[...boxes.values()].map((b) => b.y + reach(b).y + EDGE)));
  boxes.forEach((box, id) => boxes.set(id, keepInside(box, width, height)));
  return { boxes, height };
}
