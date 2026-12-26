import { useState } from 'react';
import Dialog from '../../ui/Dialog.jsx';
import Tints from './Tints.jsx';

const LIMIT = { words: 90, photo: 60 };

/** Writes new words, or edits the words or caption of a card. */
export default function CardDialog({ card, onSave, onClose }) {
  const { kind } = card;
  const isNew = !card.id;
  const [text, setText] = useState(card.text ?? '');
  const [tint, setTint] = useState(card.tint ?? 'butter');
  const clean = text.trim().replace(/\s+/g, ' ');
  const ready = kind === 'photo' || clean.length > 0;

  const save = (e) => {
    e.preventDefault();
    if (ready) onSave({ text: clean, tint });
  };
  const field = {
    value: text,
    maxLength: LIMIT[kind],
    'data-autofocus': true,
    onChange: (e) => setText(e.target.value),
  };
  return (
    <Dialog
      title={isNew ? 'Add words' : kind === 'words' ? 'Edit the words' : 'Edit the caption'}
      width={440}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="ui-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="vision-card" className="ui-btn ui-btn--primary" disabled={!ready}>
            {isNew ? 'Add to the board' : 'Save'}
          </button>
        </>
      }
    >
      <form id="vision-card" className="u-col u-gap-5 u-mt-5" onSubmit={save}>
        <label className="ui-field">
          <span className="ui-label">{kind === 'words' ? 'A few words to live by' : 'Caption'}</span>
          {kind === 'words' ? (
            <textarea
              {...field}
              className="ui-textarea u-serif u-text-lg"
              rows={2}
              placeholder="Mornings by the sea"
              onKeyDown={(e) => e.key === 'Enter' && save(e)}
            />
          ) : (
            <input {...field} className="ui-input" autoComplete="off" placeholder="Where, who or why (optional)" />
          )}
        </label>
        <div className="u-flex u-wrap u-between u-gap-2">
          <span className="ui-label" id="vision-tint-label">
            {kind === 'words' ? 'Paper' : 'Tape'}
          </span>
          <div className="u-flex" role="group" aria-labelledby="vision-tint-label">
            <Tints value={tint} onChange={setTint} />
          </div>
        </div>
      </form>
    </Dialog>
  );
}
