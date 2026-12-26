import { useCallback, useEffect, useRef, useState } from 'react';

const START_PX = 5; // a press becomes a drag after this much movement

/**
 * Mouse and pen dragging for board cards: the card itself follows the pointer.
 * Columns are found by their `data-column` attribute. Touch is left alone, so phones can still
 * scroll; there the buttons on each card do the same job.
 */
export function useCardDrag(onDrop) {
  const [drag, setDrag] = useState({ id: null, over: null });
  const cancelRef = useRef(null);
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;

  useEffect(() => () => cancelRef.current?.(), []);

  const onPointerDown = useCallback((e, task) => {
    if (e.button !== 0 || e.pointerType === 'touch' || e.target.closest('button')) return;
    const card = e.currentTarget;
    const from = { x: e.clientX, y: e.clientY + window.scrollY };
    let active = false;
    let over = null;

    const move = (ev) => {
      const dx = ev.clientX - from.x;
      const dy = ev.clientY + window.scrollY - from.y;
      if (!active && Math.hypot(dx, dy) < START_PX) return;
      active = true;
      card.style.transform = `translate(${dx}px, ${dy}px) rotate(1.2deg)`;
      over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-column]')?.dataset.column ?? null;
      setDrag((d) => (d.id === task.id && d.over === over ? d : { id: task.id, over }));
    };
    const finish = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', finish);
      window.removeEventListener('keydown', key);
      cancelRef.current = null;
      card.style.transform = '';
      setDrag({ id: null, over: null });
    };
    const up = (ev) => {
      finish();
      if (active && over) dropRef.current(task, over, { x: ev.clientX, y: ev.clientY });
    };
    const key = (ev) => ev.key === 'Escape' && finish();

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', finish);
    window.addEventListener('keydown', key);
    cancelRef.current = finish;
  }, []);

  return { drag, onPointerDown };
}
