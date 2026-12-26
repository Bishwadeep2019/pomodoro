import { Fragment, useCallback, useRef, useState } from 'react';
import Card from './Card.jsx';
import { Frame, Toolbar } from './Selection.jsx';
import { clampTilt, clampWidth, keepInside } from './layout.js';
import { usePointerEdit } from './usePointerEdit.js';

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The box after one key press, or null when the key does nothing to it. */
function nudge(box, e, scale) {
  const step = scale.width * (e.shiftKey ? 0.05 : 0.0125);
  if (ARROWS[e.key]) return { ...box, x: box.x + ARROWS[e.key][0] * step, y: box.y + ARROWS[e.key][1] * step };
  const grow = { '+': 1.06, '=': 1.06, '-': 1 / 1.06, _: 1 / 1.06 }[e.key];
  if (grow) return { ...box, w: clampWidth(box.w * grow, scale) };
  const turn = { '[': -2, ']': 2 }[e.key];
  return turn ? { ...box, tilt: clampTilt(box.tilt + turn) } : null;
}

function Empty() {
  return (
    <div className="vision-empty">
      <h2 className="u-text-xl">What do you want more of?</h2>
      <p>Drop a photo here, paste one, or add a few words. It all stays on this device.</p>
    </div>
  );
}

export default function Board({ cards, empty, layout, dropping, selected, onSelect, onChange, onEdit, onFront, onRemove }) {
  const { scale, boxes, height } = layout;
  const [spoken, setSpoken] = useState(''); // tells screen readers what a key press did
  const { draft, start } = usePointerEdit({ layout, onStart: (id) => onChange(id, {}), onDone: (id, box) => onChange(id, {}, box) });

  const onKey = (e, id) => {
    if (e.target !== e.currentTarget || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') onEdit(id);
    else if (e.key === 'Delete' || e.key === 'Backspace') onRemove(id);
    else if (e.key === 'Escape') onSelect(null);
    else {
      const next = nudge(boxes.get(id), e, scale);
      if (!next) return;
      const box = keepInside(next, scale.width, height);
      onSelect(id);
      onChange(id, {}, box);
      const percent = (v, all) => Math.round((v / all) * 100);
      setSpoken(`${percent(box.x, scale.width)}% across, ${percent(box.y, height)}% down, tilted ${Math.round(box.tilt)} degrees`);
    }
    e.preventDefault();
  };

  // Stable handlers, so moving one card does not draw the others again.
  const latest = useRef();
  latest.current = { onKey, onEdit, onSelect, start };
  const press = useCallback((e, id) => {
    latest.current.onSelect(id);
    latest.current.start(e, id, 'move');
  }, []);
  const key = useCallback((e, id) => latest.current.onKey(e, id), []);
  const edit = useCallback((id) => latest.current.onEdit(id), []);
  const select = useCallback((id) => latest.current.onSelect(id), []);

  const boxOf = (id) => (draft?.id === id ? { ...draft.box, h: boxes.get(id).h } : boxes.get(id));

  return (
    <section
      ref={layout.ref}
      className={`ui-surface vision__board ${dropping ? 'vision__board--dropping' : ''} ${draft ? 'vision__board--moving' : ''}`}
      style={{ height: layout.ready ? height : undefined }}
      aria-label="Board"
      onPointerDown={(e) => e.target === e.currentTarget && onSelect(null)}
    >
      {empty && <Empty />}
      {layout.ready &&
        cards.map((card) => (
          <Fragment key={card.id}>
            <Card
              card={card}
              box={boxOf(card.id)}
              selected={card.id === selected}
              onPress={press}
              onSelect={select}
              onKey={key}
              onEdit={edit}
            />
            {card.id === selected && <Frame id={card.id} box={boxOf(card.id)} onHandle={start} />}
            {card.id === selected && !draft && (
              <Toolbar
                card={card}
                box={boxes.get(card.id)}
                boardWidth={scale.width}
                boardHeight={height}
                onEdit={() => onEdit(card.id)}
                onTint={(tint) => onChange(card.id, { tint })}
                onFront={() => onFront(card.id)}
                onDelete={() => onRemove(card.id)}
                onClose={() => onSelect(null)}
              />
            )}
          </Fragment>
        ))}
      {dropping && <p className="vision__drop">Let go to pin it here</p>}
      <span className="u-sr-only" aria-live="polite">
        {spoken}
      </span>
    </section>
  );
}
