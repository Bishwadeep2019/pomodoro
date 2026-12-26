// The four kinds of light over the pond in the banner.
//
// `still` describes what is painted once into the picture of the water and the pond floor.
// `live` holds only numbers and lists of numbers, so any two moods can be blended while one fades
// into the other. Colours are [r, g, b]. `caustic*` is broad soft light, `net*` the fine net the
// sun draws on the floor. A `*Tone` list recolours neutral artwork: [red, green, blue (0–1,
// multiplied), then the light that lies on top: r, g, b, and how much of it].

const dawn = {
  still: {
    depth: ['#e9e9cd', '#c3d2ab', '#8fae88'],
    stones: { tones: ['#ece4cc', '#d6d3b8', '#dfcdb0', '#b9c2a4', '#c8bda2'], bed: '#d6d4b8', seen: 0.42, sand: 0.8, stone: 1, light: 0.35, shade: 0.3 },
    veil: [[236, 232, 206, 0.36], [186, 210, 164, 0.46], [118, 158, 120, 0.56]],
    lights: [{ x: 0.86, y: -0.1, r: 0.6, color: [250, 206, 164], alpha: 0.72 }],
    edge: { color: [78, 106, 80], alpha: 0.2 },
  },
  live: {
    hush: [238, 241, 220], pace: 0.7,
    caustic: [255, 246, 220], causticA: 0.1, causticB: 0.08, netA: 0.1, netB: 0.07,
    stream: [255, 252, 236], streamLight: 1.4,
    ringLight: [255, 253, 240], ringDark: [86, 112, 82], ring: 1.2,
    shadow: [42, 62, 44], shadowDark: 0.75, shadowSoft: 0.8,
    koiTone: [1, 0.97, 0.92, 255, 226, 196, 0.06],
    leafTone: [0.88, 0.88, 0.78, 255, 226, 184, 0.12],
    flowerTone: [1, 0.98, 0.95, 255, 236, 214, 0.06],
    stoneTone: [1, 0.96, 0.88, 255, 232, 200, 0.16],
    glow: 0, glint: [255, 240, 208], glintLight: 0.4,
    beam: [255, 238, 210], beamLight: 0.3, mist: 0.5,
    cherry: 1, maple: 0, lantern: 0, branchShadow: 0.16,
  },
};

const day = {
  still: {
    depth: ['#a8cbb2', '#6ea68d', '#3f7d69'],
    stones: { tones: ['#d8dcc4', '#aebfaa', '#8fa694', '#c4c3a4', '#738f80'], bed: '#a9bfa6', seen: 0.5, sand: 0.7, stone: 1, light: 0.32, shade: 0.42 },
    veil: [[160, 204, 176, 0.34], [92, 154, 128, 0.46], [44, 108, 90, 0.6]],
    lights: [{ x: 0.7, y: -0.1, r: 0.5, color: [238, 244, 206], alpha: 0.34 }],
    edge: { color: [22, 74, 62], alpha: 0.34 },
  },
  live: {
    hush: [216, 232, 212], pace: 1,
    caustic: [246, 255, 226], causticA: 0.08, causticB: 0.06, netA: 0.17, netB: 0.11,
    stream: [240, 255, 238], streamLight: 1.3,
    ringLight: [250, 255, 244], ringDark: [28, 86, 70], ring: 1.2,
    shadow: [6, 38, 32], shadowDark: 1, shadowSoft: 0.45,
    koiTone: [1, 1, 0.98, 255, 250, 232, 0.04],
    leafTone: [0.84, 0.9, 0.74, 196, 222, 130, 0.08],
    flowerTone: [1, 1, 1, 255, 255, 255, 0.03],
    stoneTone: [0.96, 1, 0.94, 226, 236, 210, 0.08],
    glow: 0, glint: [255, 255, 240], glintLight: 0.7,
    beam: [250, 252, 220], beamLight: 0.12, mist: 0,
    cherry: 1, maple: 0, lantern: 0, branchShadow: 0.24,
  },
};

const dusk = {
  still: {
    depth: ['#6a3a2c', '#472823', '#2a1819'],
    stones: { tones: ['#8c5f4a', '#6f4a40', '#a0704f', '#553a35'], bed: '#4c2f29', seen: 0.2, sand: 0.8, stone: 1, light: 0.25, shade: 0.5 },
    veil: [[110, 58, 40, 0.2], [70, 38, 32, 0.32], [36, 20, 22, 0.5]],
    lights: [
      { x: 0.86, y: -0.06, r: 0.56, color: [236, 134, 66], alpha: 0.62 },
      { x: 0.78, y: 0.1, r: 0.28, color: [255, 184, 104], alpha: 0.2 },
    ],
    edge: { color: [20, 10, 12], alpha: 0.55 },
  },
  live: {
    hush: [70, 38, 32], pace: 0.85,
    caustic: [255, 170, 104], causticA: 0.13, causticB: 0.09, netA: 0.06, netB: 0.04,
    stream: [255, 196, 140], streamLight: 1.4,
    ringLight: [255, 214, 170], ringDark: [26, 12, 12], ring: 1,
    shadow: [16, 6, 6], shadowDark: 1.1, shadowSoft: 1,
    koiTone: [1, 0.9, 0.8, 255, 160, 90, 0.07],
    leafTone: [0.66, 0.56, 0.48, 255, 150, 80, 0.1],
    flowerTone: [1, 0.88, 0.8, 255, 176, 120, 0.07],
    stoneTone: [0.86, 0.66, 0.56, 230, 120, 60, 0.08],
    glow: 0.16, glint: [255, 190, 110], glintLight: 1,
    beam: [255, 170, 96], beamLight: 0.1, mist: 0,
    cherry: 0, maple: 1, lantern: 0, branchShadow: 0.36,
  },
};

const night = {
  still: {
    depth: ['#15120f', '#0e0c0b', '#080707'],
    stones: { tones: ['#5a4a38', '#43382c', '#332b23'], bed: '#1b1612', seen: 0.1, sand: 0.6, stone: 1, light: 0.18, shade: 0.7 },
    veil: null,
    lights: [
      { x: 0.86, y: 0.5, r: 0.4, color: [255, 176, 84], alpha: 0.3 },
      { x: 0.86, y: 0.5, r: 0.14, color: [255, 206, 130], alpha: 0.2 },
    ],
    edge: { color: [3, 2, 2], alpha: 0.6 },
  },
  live: {
    hush: [15, 13, 11], pace: 0.85,
    caustic: [255, 190, 106], causticA: 0.06, causticB: 0.05, netA: 0.018, netB: 0.012,
    stream: [240, 200, 140], streamLight: 0.9,
    ringLight: [255, 222, 168], ringDark: [4, 3, 2], ring: 0.95,
    shadow: [0, 0, 0], shadowDark: 1.2, shadowSoft: 1,
    koiTone: [1, 0.93, 0.82, 255, 196, 120, 0.05],
    leafTone: [0.46, 0.46, 0.38, 255, 180, 90, 0.06],
    flowerTone: [1, 0.93, 0.86, 255, 206, 140, 0.05],
    stoneTone: [0.5, 0.45, 0.4, 255, 180, 90, 0.05],
    glow: 0.5, glint: [255, 196, 108], glintLight: 0.8,
    beam: [255, 200, 120], beamLight: 0, mist: 0,
    cherry: 0, maple: 0, lantern: 1, branchShadow: 0.3,
  },
};

const MOODS = { dawn, day, dusk, night };

export const moodOf = (name) => MOODS[name] || day;

/** The light `k` of the way (0–1) from one mood to another. */
export function blendLight(from, to, k) {
  const blend = (a, b) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
  return Object.fromEntries(Object.keys(to).map((key) => [key, blend(from[key], to[key])]));
}
