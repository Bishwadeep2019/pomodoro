// Sound settings (persisted) + YouTube link helpers.
const KEY = 'pomodoro-sounds';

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

export function loadSounds() {
  try {
    const s = { ...DEFAULT_SOUNDS, ...JSON.parse(localStorage.getItem(KEY)) };
    if (RETIRED_DEFAULTS.includes(s.youtube)) s.youtube = DEFAULT_YOUTUBE;
    return s;
  } catch {
    return DEFAULT_SOUNDS;
  }
}

export function saveSounds(s) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

/** Pull the 11-character video id out of any common YouTube URL form (or a bare id). */
export function youtubeId(input) {
  if (!input) return null;
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}
