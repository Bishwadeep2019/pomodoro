import { useEffect, useRef, useState } from 'react';
import { isDone, isDue } from '../../lib/habits.js';
import { usePlanner } from '../../state/Provider.jsx';
import { Segmented } from '../../ui/Controls.jsx';
import Icon from '../../ui/Icon.jsx';
import HabitDialog from './HabitDialog.jsx';
import HabitTile from './HabitTile.jsx';
import Flower from '../scene/Flower.jsx';
import WeekStrip from './WeekStrip.jsx';
import { useMedia } from './useMedia.js';

const LINGER_MS = 1100; // a finished tile stays this long under "To do", so you see it bloom
const IDEAS = [
  { name: 'Stretch', icon: 'leaf', tint: 'mint' },
  { name: 'Read', icon: 'book', tint: 'sky', kind: 'count', target: 10, unit: 'pages', step: 5 },
  { name: 'Walk', icon: 'walk', tint: 'rose', kind: 'time', target: 20 },
  { name: 'Write a little', icon: 'pen', tint: 'butter' },
];

/** Shown while there are no habits at all: a few that take one tap to start. */
function FirstHabits() {
  const { addHabit } = usePlanner();
  return (
    <div className="today-empty">
      <Flower className="today-empty__art" kind={0} open={false} />
      <p className="today-empty__title">Plant your first habit</p>
      <p className="u-text-sm u-soft">Small and daily works best. Start with one of these or make your own.</p>
      <div className="u-flex u-wrap u-center u-gap-2 u-mt-2">
        {IDEAS.map((idea) => (
          <button key={idea.name} type="button" className="ui-chip" onClick={() => addHabit(idea)}>
            <Icon name={idea.icon} />
            {idea.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Columns for the grid. With room for four, take the number that leaves the smaller hole in the last row. */
function useColumns(count) {
  const middle = useMedia('(min-width: 760px)'); // breakpoint md
  const large = useMedia('(min-width: 1240px)'); // breakpoint xl
  if (!middle) return 2;
  const hole = (columns) => (columns - (count % columns)) % columns;
  return large && count > 3 && hole(4) < hole(3) ? 4 : 3;
}

const NOTHING = {
  all: { title: 'A day off', text: 'None of your habits are due today.' },
  todo: { title: 'All in bloom', text: 'Every habit for today is done.' },
  done: { title: 'Still buds', text: 'Finish a habit and its flower opens here.' },
};

export default function HabitsCard() {
  const { today, habits, habitLog } = usePlanner();
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null); // a habit, or {} for a new one
  const [showResting, setShowResting] = useState(false);
  const [lingering, setLingering] = useState([]);
  const grid = useRef(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const due = habits.filter((h) => isDue(h, today));
  const resting = habits.filter((h) => !isDue(h, today));
  const done = due.filter((h) => isDone(habitLog, h, today));
  const shown = due.filter((h) => {
    if (filter === 'all') return true;
    const finished = isDone(habitLog, h, today);
    return filter === 'done' ? finished : !finished || lingering.includes(h.id);
  });
  const columns = useColumns(due.length);
  const hole = (columns - (due.length % columns)) % columns;
  const options = [
    { id: 'all', name: 'All', count: due.length },
    { id: 'todo', name: 'To do', count: due.length - done.length },
    { id: 'done', name: 'Done', count: done.length },
  ].map(({ id, name, count }) => ({
    id,
    label: (
      <>
        {name} <span className="habits__count">{count}</span>
      </>
    ),
  }));

  const linger = (id) => {
    setLingering((list) => [...list, id]);
    timers.current.push(
      setTimeout(() => {
        // the tile is about to go: keep the keyboard in the grid instead of at the top of the page
        if (filter === 'todo' && document.activeElement?.closest('.habit')?.dataset.id === id) grid.current?.focus();
        setLingering((list) => list.filter((x) => x !== id));
      }, LINGER_MS)
    );
  };

  return (
    <section className="ui-card today__habits" aria-labelledby="habits-title">
      <div className="ui-card__head habits__head">
        <h2 id="habits-title" className="ui-card__title">
          Habits
        </h2>
        {due.length > 0 && <Segmented label="Show habits" options={options} value={filter} onChange={setFilter} />}
        <button type="button" className="ui-btn ui-btn--icon habits__add" aria-label="Add a habit" title="Add a habit" onClick={() => setEditing({})}>
          <Icon name="plus" />
        </button>
      </div>

      {habits.length === 0 && <FirstHabits />}
      {habits.length > 0 && shown.length === 0 && (
        <div className="today-empty" ref={grid} tabIndex={-1}>
          <Flower className="today-empty__art" kind={0} open={filter === 'todo'} />
          <p className="today-empty__title">{NOTHING[filter].title}</p>
          <p className="u-text-sm u-soft">{NOTHING[filter].text}</p>
        </div>
      )}
      {shown.length > 0 && (
        <ul className="habits__grid" style={{ '--columns': columns }} ref={grid} tabIndex={-1} aria-label="Habits for today">
          {shown.map((h) => (
            <HabitTile key={h.id} habit={h} onEdit={() => setEditing(h)} onFinish={() => linger(h.id)} />
          ))}
          {filter === 'all' && hole > 0 && (
            <li className="habits__new" style={{ gridColumn: `span ${hole}` }}>
              <button type="button" onClick={() => setEditing({})}>
                <Icon name="plus" />
                New habit
              </button>
            </li>
          )}
        </ul>
      )}

      {habits.length > 0 && (
        <div className="habits__foot">
          <WeekStrip />
          {resting.length > 0 && (
            <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm u-soft" aria-expanded={showResting} onClick={() => setShowResting(!showResting)}>
              {showResting ? 'Hide' : 'Show'} {resting.length} not due today
            </button>
          )}
        </div>
      )}
      {showResting && resting.length > 0 && (
        <div className="u-flex u-wrap u-gap-2 u-mt-3">
          {resting.map((h) => (
            <button key={h.id} type="button" className="ui-chip habits__resting" onClick={() => setEditing(h)} aria-label={`Edit ${h.name}`}>
              <Icon name={h.icon} />
              <span className="u-truncate">{h.name}</span>
            </button>
          ))}
        </div>
      )}
      {editing && <HabitDialog habit={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}
