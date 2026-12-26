import { useRef, useState } from 'react';
import { usePlanner } from '../../state/Provider.jsx';
import Icon from '../../ui/Icon.jsx';
import Board from './Board.jsx';
import CardDialog from './CardDialog.jsx';
import { defaultWidth, toPlace } from './layout.js';
import { PHOTO_TYPES, readPhoto } from './photoFile.js';
import { useLayout } from './useLayout.js';
import { usePhotoDrops } from './usePhotoDrops.js';
import { MAX_CARDS, useVision } from './useVision.js';
import './vision.scss';

const NOTHING = [];
const FULL = `The board holds ${MAX_CARDS} cards. Take one down to make room.`;

export default function VisionPage() {
  const { notify } = usePlanner();
  const vision = useVision(notify);
  const cards = vision.cards ?? NOTHING;
  const [selected, setSelected] = useState(null);
  const layout = useLayout(cards, selected !== null);
  const { scale, boxes } = layout;
  const [editing, setEditing] = useState(null); // a card, or { kind: 'words' } for a new one
  const picker = useRef(null);
  const addWords = useRef(null);

  const find = (id) => cards.find((c) => c.id === id);
  const focusCard = (id) =>
    requestAnimationFrame(() => {
      const el = id && layout.ref.current?.querySelector(`[data-card="${id}"]`);
      if (el) el.focus();
      else addWords.current?.focus();
    });

  const change = (id, fields, box) => {
    const places = new Map([...boxes].map(([key, b]) => [key, toPlace(b, scale)]));
    vision.update(id, { ...fields, ...(box && { [scale.mode]: toPlace(box, scale), tilt: box.tilt }) }, scale.mode, places);
  };

  const addPhotos = async (files, point) => {
    const photos = [];
    let problem = null;
    for (const file of files) {
      try {
        photos.push(await readPhoto(file)); // one at a time: big photos need a lot of memory
      } catch (error) {
        problem = error.message;
      }
    }
    const board = layout.ref.current?.getBoundingClientRect();
    if (!board) return; // the page was left meanwhile
    const onBoard = point && point.y > board.top && point.y < board.bottom && point.x > board.left && point.x < board.right;
    let last = null;
    photos.forEach((photo, i) => {
      const card = { kind: 'photo', ...photo };
      const box = { x: point?.x - board.left + i * 28, y: point?.y - board.top + i * 28, w: defaultWidth(card, scale.mode) * scale.across };
      const id = vision.add({ ...card, ...(onBoard && { [scale.mode]: toPlace(box, scale) }) });
      if (id) last = id;
      else problem = FULL;
    });
    if (last) {
      setSelected(last);
      focusCard(last);
    }
    if (problem) notify(problem);
  };
  const dropping = usePhotoDrops(addPhotos);

  const save = (fields) => {
    setEditing(null);
    if (editing.id) {
      change(editing.id, { ...fields, sample: Boolean(editing.sample) && fields.text === editing.text });
      return;
    }
    const id = vision.add({ kind: 'words', ...fields });
    if (!id) {
      notify(FULL);
      return;
    }
    setSelected(id);
    setTimeout(() => focusCard(id)); // after the dialog has given focus back
  };

  const remove = (id) => {
    const index = cards.findIndex((c) => c.id === id);
    const card = cards[index];
    change(id, {}); // pins the rest where they are
    vision.remove(id);
    setSelected(null);
    focusCard((cards[index + 1] ?? cards[index - 1])?.id);
    const name = card.text ? `“${card.text}”` : card.kind === 'photo' ? 'the photo' : 'the card';
    notify(`Took down ${name}.`, () => vision.restore(card, index));
  };

  const clearSamples = () => {
    const samples = cards.filter((c) => c.sample);
    vision.clearSamples();
    setSelected(null);
    focusCard(null);
    notify('The examples are gone.', () => samples.forEach((card, i) => vision.restore(card, i)));
  };

  const hasSamples = cards.some((c) => c.sample);
  return (
    <main className="page vision">
      <header className="page__head">
        <div className="vision__intro">
          <h1 className="page__title">Vision board</h1>
          <p className="u-soft">A place for the life you are building.</p>
        </div>
        <div className="u-flex u-gap-2 u-push">
          <button type="button" className="ui-btn" ref={addWords} onClick={() => setEditing({ kind: 'words' })}>
            <Icon name="words" /> Add words
          </button>
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => picker.current.click()}>
            <Icon name="photo" /> Add photo
          </button>
          <input
            ref={picker}
            type="file"
            accept={PHOTO_TYPES.join(',')}
            multiple
            hidden
            onChange={(e) => {
              addPhotos([...e.target.files]);
              e.target.value = '';
            }}
          />
        </div>
      </header>

      <Board
        cards={cards}
        empty={vision.cards?.length === 0}
        layout={layout}
        dropping={dropping}
        selected={find(selected) ? selected : null}
        onSelect={setSelected}
        onChange={change}
        onEdit={(id) => setEditing(find(id))}
        onFront={vision.raise}
        onRemove={remove}
      />

      <footer className="vision__foot">
        {cards.length > 0 && (
          <p className="ui-surface vision__hint" id="vision-keys">
            <span className="vision__hint-touch">Drag a card to move it. Tap it for its tools.</span>
            <span className="vision__hint-keys">
              Drag to move, or use the keys: <kbd>arrows</kbd> move <kbd>+</kbd> <kbd>−</kbd> size <kbd>[</kbd> <kbd>]</kbd> tilt <kbd>Enter</kbd> edit <kbd>Delete</kbd> remove
            </span>
          </p>
        )}
        {hasSamples && (
          <p className="ui-surface vision__hint">
            These are examples.
            <button type="button" className="vision__link" onClick={clearSamples}>
              Clear them
            </button>
          </p>
        )}
      </footer>

      {editing && <CardDialog card={editing} onSave={save} onClose={() => setEditing(null)} />}
    </main>
  );
}
