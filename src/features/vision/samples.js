/** The board on the very first visit. x and y are card centres; see layout.js for the units. */
export const SAMPLES = [
  { kind: 'photo', art: 'dawn', ratio: 4 / 3, text: 'First light, from the top', tint: 'butter', tilt: -3, wide: { x: 0.2, y: 0.205, w: 0.32 } },
  { kind: 'words', text: 'Slow mornings', tint: 'peach', tilt: 2, wide: { x: 0.515, y: 0.13, w: 0.21 } },
  { kind: 'photo', art: 'tea', ratio: 4 / 5, text: 'Tea before screens', tint: 'mint', tilt: 3, wide: { x: 0.82, y: 0.215, w: 0.235 } },
  { kind: 'words', text: 'Finish what I start', tint: 'sky', tilt: -2, wide: { x: 0.185, y: 0.49, w: 0.235 } },
  { kind: 'photo', art: 'rain', ratio: 4 / 5, text: 'Walk home the long way', tint: 'rose', tilt: -2, wide: { x: 0.515, y: 0.39, w: 0.225 } },
  { kind: 'words', text: 'Softer and stronger', tint: 'lilac', tilt: 2, wide: { x: 0.81, y: 0.505, w: 0.245 } },
].map((card, i) => ({ ...card, id: `sample-${i}`, z: i + 1, sample: true }));
