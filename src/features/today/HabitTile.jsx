import { TINTS, isDone, streakOf, valueOn } from '../../lib/habits.js';
import { centerOf } from '../../lib/dom.js';
import { usePlanner } from '../../state/Provider.jsx';
import { Check } from '../../ui/Controls.jsx';
import Icon from '../../ui/Icon.jsx';
import Ring from '../../ui/Ring.jsx';
import Flower from '../scene/Flower.jsx';

function stateLine({ kind, target, unit }, value) {
  if (value >= target) return kind === 'check' ? 'Done' : `Done, ${value} ${unit}`;
  return kind === 'check' || !value ? (kind === 'check' ? 'Not yet' : `0 of ${target} ${unit}`) : `${value} of ${target} ${unit}`;
}

/** What you can do with a habit right on its tile. */
function Actions({ habit, value, done, onValue }) {
  const { startItem } = usePlanner();
  const { kind, name, step, unit } = habit;
  if (kind === 'check') return <Check checked={done} label={name} onChange={(on, el) => onValue(on ? 1 : 0, el)} />;
  return (
    <>
      {kind === 'time' ? (
        <button type="button" className="habit__btn habit__btn--main" aria-label={`Start a session for ${name}`} title="Start a session" onClick={() => startItem({ kind: 'habit', id: habit.id })}>
          <Icon name="play" />
        </button>
      ) : (
        <button type="button" className="habit__btn" aria-label={`${name}: take away ${step} ${unit}`} disabled={!value} onClick={(e) => onValue(Math.max(0, value - step), e.currentTarget)}>
          <Icon name="minus" />
        </button>
      )}
      <button
        type="button"
        className={`habit__btn ${kind === 'count' ? 'habit__btn--main' : ''}`}
        aria-label={`${name}: add ${step} ${unit}`}
        title={`Add ${step} ${unit}`}
        onClick={(e) => onValue(value + step, e.currentTarget)}
      >
        <Icon name="plus" />
      </button>
    </>
  );
}

export default function HabitTile({ habit, onEdit, onFinish }) {
  const { today, habitLog, setHabitValue } = usePlanner();
  const value = valueOn(habitLog, habit, today);
  const done = isDone(habitLog, habit, today);
  const streak = streakOf(habitLog, habit, today);
  const progress = value / habit.target;

  const setValue = (next, el) => {
    if (!done && next >= habit.target) onFinish();
    setHabitValue(habit, next, centerOf(el));
  };

  return (
    <li className={`ui-tile ui-tile--tinted u-tint-${habit.tint} habit ${done ? 'habit--done' : ''}`} data-id={habit.id}>
      <div className="habit__top">
        {habit.kind === 'check' ? (
          <span className="habit__icon">
            <Icon name={habit.icon} />
          </span>
        ) : (
          <Ring value={progress} size={46} stroke={4}>
            <Icon name={habit.icon} />
          </Ring>
        )}
        <Flower className="habit__flower" kind={TINTS.indexOf(habit.tint)} open={done} />
        <button type="button" className="habit__more" aria-label={`Edit ${habit.name}`} title="Edit" onClick={onEdit}>
          <Icon name="more" />
        </button>
      </div>
      <h3 className="habit__name" title={habit.name}>
        {habit.name}
      </h3>
      <p className="habit__state">{stateLine(habit, value)}</p>
      <div className="habit__foot">
        {streak > 0 && (
          <span className="habit__streak" title={`${streak} in a row`}>
            <Icon name="flame" />
            <span aria-hidden="true">{streak}</span>
            <span className="u-sr-only">{streak} in a row</span>
          </span>
        )}
        <span className="habit__actions">
          <Actions habit={habit} value={value} done={done} onValue={setValue} />
        </span>
      </div>
    </li>
  );
}
