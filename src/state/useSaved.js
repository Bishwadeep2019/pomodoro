import { useCallback, useEffect, useRef, useState } from 'react';
import { onOtherTab, readJson, writeJson } from '../lib/storage.js';

const asIs = (value) => value;

/**
 * State that is kept in localStorage under `key` and follows changes made in other tabs.
 * `clean` repairs what was saved; `load` can replace the first read.
 */
export function useSaved(key, fallback, { clean = asIs, load } = {}) {
  // `own` is false for a value another tab saved: writing it back could undo a newer change of that tab
  const [state, setState] = useState(() => ({ value: load ? load() : clean(readJson(key, fallback)), own: true }));
  const setValue = useCallback(
    (next) => setState((s) => ({ value: typeof next === 'function' ? next(s.value) : next, own: true })),
    []
  );
  useEffect(() => {
    if (state.own) writeJson(key, state.value);
  }, [key, state]);

  const latest = useRef(null);
  latest.current = { fallback, clean };
  useEffect(
    () => onOtherTab(key, latest.current.fallback, (saved) => setState({ value: latest.current.clean(saved), own: false })),
    [key]
  );
  return [state.value, setValue];
}
