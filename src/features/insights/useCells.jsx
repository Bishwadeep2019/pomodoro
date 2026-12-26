import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const GAP = 10;
const EDGE = 8;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The closest cell in one direction, judged by where the cells are on the screen. */
function nextCell(cells, from, [dx, dy]) {
  const a = from.getBoundingClientRect();
  let best = null;
  let bestScore = Infinity;
  cells.forEach((cell) => {
    const b = cell.getBoundingClientRect();
    const x = b.left + b.width / 2 - a.left - a.width / 2;
    const y = b.top + b.height / 2 - a.top - a.height / 2;
    const along = dx ? x * dx : y * dy;
    const score = along + 4 * Math.abs(dx ? y : x);
    if (cell !== from && along > 1 && score < bestScore) [best, bestScore] = [cell, score];
  });
  return best;
}

function Tip({ target, title, rows, text }) {
  const box = useRef(null);
  useLayoutEffect(() => {
    const place = () => {
      const el = box.current;
      const at = target.getBoundingClientRect();
      const left = Math.min(window.innerWidth - el.offsetWidth - EDGE, Math.max(EDGE, at.left + at.width / 2 - el.offsetWidth / 2));
      const above = at.top - el.offsetHeight - GAP;
      el.style.translate = `${Math.round(left)}px ${Math.round(above < EDGE ? at.bottom + GAP : above)}px`;
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  });
  return createPortal(
    <div ref={box} className="tip" aria-hidden="true">
      <p className="tip__title">{title}</p>
      {rows.map(([label, value]) => (
        <p key={label} className="tip__row">
          <span>{label}</span>
          <strong>{value}</strong>
        </p>
      ))}
      {text && <p className="tip__text">{text}</p>}
    </div>,
    document.body
  );
}

/**
 * Makes the marks of a chart readable by pointer, touch and keyboard. The group is one Tab stop and
 * the arrow keys move inside it. `describe(key)` gives { title, rows: [[label, value]], text? } for
 * the tooltip and the spoken label. `start` is the mark that Tab lands on first.
 */
export function useCells(describe, start) {
  const [picked, setPicked] = useState(null);
  const [tip, setTip] = useState(null); // { key, target }
  const home = picked ?? start;

  const cellOf = (e) => e.target.closest?.('[data-cell]');
  const show = (target) => target && target.dataset.cell !== tip?.key && setTip({ key: target.dataset.cell, target });
  const hide = () => setTip(null);

  const groupProps = {
    onPointerMove: (e) => {
      if (e.pointerType !== 'mouse') return;
      const cell = cellOf(e);
      if (cell) show(cell);
      else hide();
    },
    onPointerLeave: (e) => e.pointerType === 'mouse' && hide(),
    onClick: (e) => {
      const cell = cellOf(e);
      if (!cell) return;
      cell.focus({ preventScroll: true });
      setPicked(cell.dataset.cell);
      setTip({ key: cell.dataset.cell, target: cell });
    },
    onFocus: (e) => show(cellOf(e)),
    onBlur: hide,
    onKeyDown: (e) => {
      if (e.key === 'Escape') hide();
      const cell = cellOf(e);
      const cells = [...e.currentTarget.querySelectorAll('[data-cell]')];
      let next = null;
      if (ARROWS[e.key]) next = nextCell(cells, cell, ARROWS[e.key]);
      else if (e.key === 'Home') next = cells[0];
      else if (e.key === 'End') next = cells.at(-1);
      else return;
      e.preventDefault();
      if (!next) return;
      setPicked(next.dataset.cell);
      next.focus();
    },
  };

  const cellProps = (key) => {
    const { title, rows, text } = describe(key);
    return {
      'data-cell': key,
      'data-on': tip?.key === key || undefined,
      role: 'img',
      tabIndex: key === home ? 0 : -1,
      'aria-label': `${title}: ${[...rows.map(([label, value]) => `${label} ${value}`), text].filter(Boolean).join(', ')}`,
    };
  };

  const open = tip && tip.target.isConnected ? tip : null;
  return { groupProps, cellProps, tip: open && <Tip target={open.target} {...describe(open.key)} /> };
}

/** The size of an element, so charts are drawn at their real size and text never scales. */
export function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const measure = () => setSize({ width: ref.current.clientWidth, height: ref.current.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}
