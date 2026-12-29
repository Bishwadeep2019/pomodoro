/** All keys share this prefix, so Clear data can find them. */
export const PREFIX = 'pomodoro-';

// What the browser refused to keep. It lives until the page closes, so the app works on without storage.
const unsaved = new Map();
let onProblem = null;

/** `listener` hears once when changes can no longer be saved. */
export function watchStorage(listener) {
  onProblem = listener;
  if (unsaved.size) report();
  return () => {
    onProblem = null;
  };
}

function report() {
  onProblem?.();
  if (onProblem) onProblem = () => {}; // once is enough
}

export function readText(key) {
  if (unsaved.has(key)) return unsaved.get(key);
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function writeText(key, text) {
  try {
    localStorage.setItem(PREFIX + key, text);
    unsaved.delete(key);
  } catch {
    unsaved.set(key, text);
    report();
  }
}

function parse(text, fallback) {
  try {
    return JSON.parse(text) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Saved JSON for a key, or `fallback` when there is none or it cannot be read. */
export const readJson = (key, fallback) => parse(readText(key), fallback);

export const writeJson = (key, value) => writeText(key, JSON.stringify(value));

/** Calls `listener(json)` when another tab saves `key`; `fallback` when it was removed or cannot be read. */
export function onOtherTab(key, fallback, listener) {
  const hear = (event) => {
    if (event.key !== PREFIX + key) return;
    unsaved.delete(key);
    listener(parse(event.newValue, fallback));
  };
  window.addEventListener('storage', hear);
  return () => window.removeEventListener('storage', hear);
}

export function clearStorage() {
  unsaved.clear();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    // nothing was ever saved
  }
}

/** A plain object, whatever was saved. */
export const asRecord = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
