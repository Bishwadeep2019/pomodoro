import { useEffect, useState } from 'react';
import { readJson, writeJson } from '../lib/storage.js';

/** State that is kept in localStorage under `key`. `load` can replace the plain read. */
export function useSaved(key, fallback, load) {
  const [value, setValue] = useState(() => (load ? load() : readJson(key, fallback)));
  useEffect(() => writeJson(key, value), [key, value]);
  return [value, setValue];
}
