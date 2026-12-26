import { streakOf, valueOn } from '../../lib/habits.js';
import { formatDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import Icon from '../../ui/Icon.jsx';
import Empty from './Empty.jsx';
import { useCells } from './useCells.jsx';
import { STATES, bestStreak, longDay, stateOn } from './week.js';

const R = 9;
const ROUND = 2 * Math.PI * R;

/** One day of one habit. Each state has its own shape, so colour is never needed to read it. */
function Mark({ state, share = 0.5 }) {
  return (
    <svg className={`mark mark--${state}`} viewBox="0 0 24 24" aria-hidden="true">
      {state === 'off' ? <circle className="mark__dot" cx="12" cy="12" r="2" /> : <circle className="mark__ring" cx="12" cy="12" r={state === 'done' ? 11 : R} />}
      {state === 'part' && (
        <circle className="mark__part" cx="12" cy="12" r={R} strokeDasharray={`${ROUND * Math.min(0.9, Math.max(0.12, share))} ${ROUND}`} transform="rotate(-90 12 12)" />
      )}
      {state === 'done' && <path className="mark__sign" d="M7 12.4l3.3 3.3 6.7-7.2" />}
      {state === 'missed' && <path className="mark__sign" d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6" />}
    </svg>
  );
}

export default function HabitMatrix({ week }) {
  const { habits, habitLog, today } = usePlanner();
  const amount = (habit, day) =>
    habit.kind === 'check' ? [] : [['Amount', `${valueOn(habitLog, habit, day)} of ${habit.target} ${habit.unit}`]];
  const { groupProps, cellProps, tip } = useCells((key) => {
    const [id, day] = key.split('|');
    const habit = habits.find((h) => h.id === id);
    const state = stateOn(habitLog, habit, day, today);
    return {
      title: `${habit.name}, ${longDay(day)}`,
      rows: [['Status', day < habit.created && state === 'off' ? 'Not started yet' : STATES[state]], ...(state === 'off' ? [] : amount(habit, day))],
    };
  }, habits[0] && `${habits[0].id}|${week.includes(today) ? today : week[0]}`);

  return (
    <section className="ui-card insights__habits" aria-labelledby="ins-habits">
      <div className="ui-card__head">
        <h2 id="ins-habits" className="ui-card__title">
          Habits by day
        </h2>
      </div>
      {!habits.length ? (
        <Empty icon="leaf" text="No habits yet. Add one on Today and each day you keep it gets a mark here." />
      ) : (
        <>
          <div className="matrix" role="group" aria-label="Habits by day. Use the arrow keys to move." {...groupProps}>
            <div className="matrix__row matrix__row--head" aria-hidden="true">
              <span className="matrix__name" />
              <div className="matrix__days">
                {week.map((day) => (
                  <span key={day} className={`matrix__day ${day === today ? 'is-today' : ''}`}>
                    {formatDay(day, { weekday: 'short' })}
                    <strong>{formatDay(day, { day: 'numeric' })}</strong>
                  </span>
                ))}
              </div>
              <span className="matrix__streak">Streak</span>
              <span className="matrix__best">Best</span>
            </div>
            {habits.map((habit) => {
              const best = bestStreak(habitLog, habit, today);
              return (
                <div key={habit.id} className="matrix__row">
                  <span className={`matrix__name u-tint-${habit.tint}`}>
                    <span className="matrix__icon">
                      <Icon name={habit.icon} />
                    </span>
                    <span className="matrix__label">{habit.name}</span>
                  </span>
                  <div className="matrix__days">
                    {week.map((day) => (
                      <span key={day} className={`matrix__cell ${day === today ? 'is-today' : ''}`} {...cellProps(`${habit.id}|${day}`)}>
                        <Mark state={stateOn(habitLog, habit, day, today)} share={valueOn(habitLog, habit, day) / habit.target} />
                      </span>
                    ))}
                  </div>
                  <span className="matrix__streak">
                    <span className="matrix__word">Streak </span>
                    <strong>{streakOf(habitLog, habit, today)}</strong>
                  </span>
                  <span className="matrix__best">
                    <span className="matrix__word">Best </span>
                    <strong>{best}</strong>
                  </span>
                </div>
              );
            })}
          </div>
          <ul className="legend" aria-hidden="true">
            {Object.entries(STATES).map(([state, label]) => (
              <li key={state}>
                <Mark state={state} />
                {label}
              </li>
            ))}
          </ul>
        </>
      )}
      {tip}
    </section>
  );
}
