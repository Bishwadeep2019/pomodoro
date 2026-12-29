// Sound settings (persisted) + YouTube link helpers.
import { SOUND_OPTIONS } from './ambience.js';
import { asRecord, readJson, writeJson } from './storage.js';

// Lofi Girl's "lofi hip hop radio" live stream (checked Dec 2026). Live stream links change
// when a channel restarts its stream — if this one goes dark, paste a new link in the app.
export const DEFAULT_YOUTUBE = 'https://www.youtube.com/live/rFZHOHl-L8A';
const RETIRED_DEFAULTS = ['https://www.youtube.com/watch?v=jfKfPfyJRdk'];

export const DEFAULT_SOUNDS = {
  work: 'rain',
  break: 'lofi',
  volume: 0.6,
  chime: true,
  youtube: DEFAULT_YOUTUBE,
};

const known = (id, fallback) => (SOUND_OPTIONS.some((o) => o.id === id) ? id : fallback);

export function loadSounds() {
  const s = { ...DEFAULT_SOUNDS, ...asRecord(readJson('sounds', null)) };
  return {
    work: known(s.work, DEFAULT_SOUNDS.work),
    break: known(s.break, DEFAULT_SOUNDS.break),
    volume: Number.isFinite(s.volume) ? Math.min(1, Math.max(0, s.volume)) : DEFAULT_SOUNDS.volume,
    chime: Boolean(s.chime),
    youtube: typeof s.youtube === 'string' && !RETIRED_DEFAULTS.includes(s.youtube) ? s.youtube : DEFAULT_YOUTUBE,
  };
}

export const saveSounds = (s) => writeJson('sounds', s);

/** Pull the 11-character video id out of any common YouTube URL form (or a bare id). */
export function youtubeId(input) {
  if (!input) return null;
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}
