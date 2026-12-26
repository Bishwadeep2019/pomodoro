import { addDays, formatDay, isCarriedOver, weekOf } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import Icon from '../../ui/Icon.jsx';

/** The chosen day, its week, and how much of it is done. Children go underneath. */
export default function DayHeader({ day, done, total, onDay, children }) {
  const { tasks, today } = usePlanner();
  const isToday = day === today;
  const hasOpen = (d) => tasks.some((t) => t.status !== 'done' && (t.day === d || (d === today && isCarriedOver(t, today))));

  return (
    <section className="ui-card board-head">
      <div className="u-flex u-gap-4 board-head__date">
        <span className="board-head__sun" aria-hidden="true">
          {formatDay(day, { day: 'numeric' })}
        </span>
        <div>
          <h1 className="u-text-xl">{isToday ? 'Today' : formatDay(day, { weekday: 'long' })}</h1>
          <p className="u-text-sm u-soft">
            {formatDay(day, { weekday: isToday ? 'long' : undefined, day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      <nav className="day-picker" aria-label="Choose a day">
        <button type="button" className="day-picker__step" onClick={() => onDay(addDays(day, -7))} aria-label="Previous week">
          <Icon name="left" />
        </button>
        {weekOf(day).map((d) => (
          <button
            key={d}
            type="button"
            className={`day-picker__day ${d === today ? 'day-picker__day--today' : ''}`}
            aria-pressed={d === day}
            aria-label={formatDay(d, { weekday: 'long', day: 'numeric', month: 'long' })}
            onClick={() => onDay(d)}
          >
            <span>{formatDay(d, { weekday: 'short' })}</span>
            <strong>{formatDay(d, { day: 'numeric' })}</strong>
            <i className={hasOpen(d) ? 'on' : ''} />
          </button>
        ))}
        <button type="button" className="day-picker__step" onClick={() => onDay(addDays(day, 7))} aria-label="Next week">
          <Icon name="right" />
        </button>
      </nav>

      <div className="board-head__score">
        <strong className="u-text-lg">
          {done} of {total}
        </strong>
        <span className="u-text-sm u-soft">done</span>
        {!isToday && (
          <button type="button" className="ui-chip" onClick={() => onDay(today)}>
            Back to today
          </button>
        )}
      </div>
      <div className="board-head__add">{children}</div>
    </section>
  );
}
