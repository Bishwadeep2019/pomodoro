import { useState } from 'react';
import { MAX_POMOS } from '../../lib/tasks.js';

const EMPTY = { title: '', time: '', pomos: 1 };

export default function AddTask({ onAdd }) {
  const [draft, setDraft] = useState(EMPTY);
  const set = (field) => (e) => setDraft({ ...draft, [field]: e.target.value });
  const ready = Boolean(draft.title.trim());

  return (
    <form
      className="add-task"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        onAdd(draft);
        setDraft(EMPTY);
      }}
    >
      <input
        className="ui-input add-task__title"
        placeholder="What needs doing?"
        aria-label="Task title"
        maxLength={120}
        value={draft.title}
        onChange={set('title')}
      />
      <input className="ui-input" type="time" aria-label="Start time (optional)" value={draft.time} onChange={set('time')} />
      <select className="ui-select" aria-label="Estimated pomodoros" value={draft.pomos} onChange={set('pomos')}>
        {Array.from({ length: MAX_POMOS }, (_, i) => (
          <option key={i} value={i + 1}>
            {i + 1} {i ? 'pomodoros' : 'pomodoro'}
          </option>
        ))}
      </select>
      <button className="ui-btn ui-btn--primary" disabled={!ready}>
        Add task
      </button>
    </form>
  );
}
