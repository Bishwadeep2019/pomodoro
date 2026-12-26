/** All keys share this prefix, so Clear data can find them. */
export const PREFIX = 'pomodoro-';

/** Saved JSON for a key, or `fallback` when there is none or it cannot be read. */
export function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export function clearStorage() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}
