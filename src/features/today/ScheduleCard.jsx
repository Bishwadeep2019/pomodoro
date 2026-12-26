import { useRef } from 'react';
import { centerOf } from '../../lib/dom.js';
import { isCarriedOver, tasksForDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import { Check } from '../../ui/Controls.jsx';
import Icon from '../../ui/Icon.jsx';
import Flower from '../scene/Flower.jsx';
import { buildRows, clock, timedEntries } from './timeline.js';

const sessions = (n) => `${n} ${n === 1 ? 'session' : 'sessions'}`;

/** Today's tasks that have no time. All of them count towards the day, so all of them show. */
function AnyTime({ tasks, today, onToggle }) {
  const { startItem } = usePlanner();
  return (
    <div className="any-time">
      <h3 className="ui-label">Any time today</h3>
      <ul>
        {tasks.map((t) => {
          const done = t.status === 'done';
          return (
            <li key={t.id} className={`any-time__row ${done ? 'line--done' : ''}`}>
              <span className="u-grow">
                <span className="line__title">{t.title}</span>
                <span className="line__detail">{done ? 'Done' : isCarriedOver(t, today) ? 'Carried over from before' : t.status === 'doing' ? 'In progress' : 'No set time'}</span>
              </span>
              {!done && (
                <button type="button" className="ui-btn ui-btn--quiet ui-btn--icon ui-btn--sm" aria-label={`Start ${t.title}`} title="Start" onClick={() => startItem({ kind: 'task', id: t.id })}>
                  <Icon name="play" />
                </button>
              )}
              <Check checked={done} label={`Done: ${t.title}`} onChange={(on, el) => onToggle({ kind: 'task', item: t }, on, el)} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Second line of an entry: what it takes, or how far it is. */
function detail({ kind, item, value, done }) {
  if (done) return 'Done';
  if (kind === 'task') return item.status === 'doing' ? 'In progress' : sessions(Math.max(1, item.pomos - item.donePomos));
  if (item.kind === 'check') return 'Habit';
  return value ? `${value} of ${item.target} ${item.unit}` : `${item.target} ${item.unit}`;
}

function Entry({ entry, onToggle }) {
  const { startItem } = usePlanner();
  const { kind, item, title, done } = entry;
  const canStart = !done && (kind === 'task' || item.kind === 'time');
  return (
    <li className={`line line--entry ${done ? 'line--done' : ''} ${kind === 'habit' ? `line--habit u-tint-${item.tint}` : ''}`}>
      <time className="line__time">{entry.time}</time>
      <button
        type="button"
        className="line__body"
        aria-label={canStart ? `Start ${title}` : `${done ? 'Not done after all' : 'Done'}: ${title}`}
        onClick={(e) => (canStart ? startItem({ kind, id: item.id }) : onToggle(entry, !done, e.currentTarget))}
      >
        <span className="u-grow">
          <span className="line__title">{title}</span>
          <span className="line__detail">{detail(entry)}</span>
        </span>
        {canStart && <Icon name="play" className="line__play" />}
      </button>
      <Check checked={done} label={`Done: ${title}`} onChange={(on, el) => onToggle(entry, on, el)} />
    </li>
  );
}

function NowRow({ now, until, last }) {
  return (
    <li className="line line--now" aria-label={`Now, ${clock(now)}`}>
      <span className="line__time">{clock(now)}</span>
      <span className="line__free">{until ? `Free until ${until}` : last ? 'Nothing else planned' : 'Now'}</span>
    </li>
  );
}

export default function ScheduleCard() {
  const { today, now, tasks, habits, habitLog, completeTask, moveTaskBack, setHabitValue, openQuickAdd } = usePlanner();
  const before = useRef({}); // what a habit stood at before it was ticked here, for unticking
  const entries = timedEntries({ tasks, habits, habitLog, today });
  const untimed = tasksForDay(tasks, today, today)
    .filter((t) => !t.time)
    .sort((a, b) => (a.status === 'done') - (b.status === 'done'));

  const toggle = ({ kind, item, value }, on, el) => {
    if (kind === 'task') {
      if (on) completeTask(item, centerOf(el));
      else moveTaskBack(item);
      return;
    }
    if (on) before.current[item.id] = value;
    setHabitValue(item, on ? item.target : before.current[item.id] ?? 0, centerOf(el));
  };

  return (
    <section className={`ui-card today__schedule ${entries.length || untimed.length ? '' : 'today__schedule--empty'}`} aria-labelledby="schedule-title">
      <div className="ui-card__head">
        <h2 id="schedule-title" className="ui-card__title">
          Schedule
        </h2>
      </div>
      {entries.length === 0 && untimed.length === 0 && (
        <div className="today-empty">
          <Flower className="today-empty__art" kind={2} open={false} />
          <p className="today-empty__title">Open water all day</p>
          <p className="u-text-sm u-soft">Give a task or a habit a time and it shows up here.</p>
          <button type="button" className="ui-btn ui-btn--sm u-mt-2" onClick={openQuickAdd}>
            <Icon name="plus" />
            Plan something
          </button>
        </div>
      )}
      {entries.length > 0 && (
        <ol className="timeline">
          {buildRows(entries, now).map((row) => {
            if (row.type === 'now') return <NowRow key={row.key} now={now} until={row.until} last={row.last} />;
            if (row.type === 'gap')
              return (
                <li key={row.key} className="line line--gap">
                  <span className="line__free">Free until {row.until}</span>
                </li>
              );
            return <Entry key={row.key} entry={row} onToggle={toggle} />;
          })}
        </ol>
      )}
      {untimed.length > 0 && <AnyTime tasks={untimed} today={today} onToggle={toggle} />}
    </section>
  );
}
