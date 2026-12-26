import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { layoutCards, scaleOf } from './layout.js';

const SCROLLBAR = 24; // wider than any scrollbar

const same = (a, b) => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
};

/**
 * Measures the board and its cards, and works out where everything goes. While `hold` is true the board
 * can grow but not shrink, so the page does not jump under a card that is being arranged.
 */
export function useLayout(cards, hold) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState({});
  const last = useRef({ width: 0, before: 0, at: 0, heights: {} });

  const measure = useCallback(() => {
    const board = ref.current;
    if (!board) return;
    const seen = last.current;

    // A page scrollbar can come and go because of the board's own height. Stay with the smaller width then.
    const w = board.clientWidth;
    const bounce = w === seen.before && w > seen.width && w - seen.width < SCROLLBAR && performance.now() - seen.at < 400;
    if (w !== seen.width && !bounce) {
      Object.assign(seen, { width: w, before: seen.width, at: performance.now() });
      setWidth(w);
    }

    const next = Object.fromEntries([...board.querySelectorAll('[data-card]')].map((el) => [el.dataset.card, el.offsetHeight]));
    if (!same(seen.heights, next)) {
      seen.heights = next;
      setHeights(next);
    }
  }, []);

  useLayoutEffect(measure); // every render: a card's height follows its text and width
  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    document.fonts?.addEventListener('loadingdone', measure);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [measure]);

  const scale = useMemo(() => scaleOf(width || 1), [width]);
  const { boxes, height: needed } = useMemo(() => layoutCards(cards, heights, scale), [cards, heights, scale]);
  const held = useRef({ width, height: 0 });
  const height = hold && held.current.width === width ? Math.max(needed, held.current.height) : needed;
  held.current = { width, height };
  return { ref, ready: width > 0, scale, boxes, height };
}
