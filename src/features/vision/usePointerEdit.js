import { useEffect, useRef, useState } from 'react';
import { clampTilt, clampWidth, keepInside } from './layout.js';

const SLOP = 5; // pixels before a press becomes a drag
const SCROLL_ZONE = 70;

const angle = (p, box) => (Math.atan2(p.y - box.y, p.x - box.x) * 180) / Math.PI;
const distance = (p, box) => Math.hypot(p.x - box.x, p.y - box.y);

/** What the pointer does to the box, from where it went down (`from`) to where it is now (`to`). */
const EDITS = {
  move: (box, from, to) => ({ ...box, x: box.x + to.x - from.x, y: box.y + to.y - from.y }),
  resize: (box, from, to, scale) => ({ ...box, w: clampWidth((box.w * distance(to, box)) / distance(from, box), scale) }),
  tilt: (box, from, to) => {
    const turn = ((angle(to, box) - angle(from, box) + 540) % 360) - 180;
    const tilt = clampTilt(Math.round((box.tilt + turn) * 2) / 2);
    return { ...box, tilt: Math.abs(tilt) < 1.5 ? 0 : tilt }; // easy to set straight
  },
};

/** Moving, resizing and tilting with mouse, pen or finger. `draft` is { id, box } while it happens. */
export function usePointerEdit({ layout, onStart, onDone }) {
  const [draft, setDraft] = useState(null);
  const latest = useRef();
  latest.current = { layout, onStart, onDone };
  const stop = useRef(null);
  useEffect(() => () => stop.current?.(), []);

  const start = (e, id, action) => {
    if (e.button !== 0 || stop.current) return;
    const { pointerId } = e;
    const board = layout.ref.current;
    const first = layout.boxes.get(id);
    const at = (ev) => {
      const r = board.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top };
    };
    const from = at(e);
    const downAt = { x: e.clientX, y: e.clientY };
    let box = null;

    const onMove = (ev) => {
      if (ev.pointerId !== pointerId) return;
      if (!box && Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y) < SLOP) return;
      if (!box) latest.current.onStart(id);
      const { scale, height, boxes } = latest.current.layout;
      const h = boxes.get(id)?.h ?? first.h;
      box = keepInside({ ...EDITS[action](first, from, at(ev), scale), h }, scale.width, height);
      setDraft({ id, box });
      // a long board scrolls along when a card is carried to the edge of the screen
      if (action === 'move' && ev.clientY < SCROLL_ZONE) window.scrollBy(0, -12);
      if (action === 'move' && ev.clientY > window.innerHeight - SCROLL_ZONE) window.scrollBy(0, 12);
    };
    const finish = (keep) => {
      stop.current();
      if (keep && box) latest.current.onDone(id, box);
      setDraft(null);
    };
    const onUp = (ev) => ev.pointerId === pointerId && finish(true);
    const onCancel = (ev) => ev.pointerId === pointerId && finish(false);
    const onKey = (ev) => {
      if (ev.key !== 'Escape') return;
      ev.stopPropagation();
      finish(false);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey, true);
    stop.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey, true);
      stop.current = null;
    };
  };

  return { draft, start };
}
