import { dayOf } from '../../lib/days.js';
import { usePlanner } from '../../state/Provider.jsx';
import Icon from '../../ui/Icon.jsx';
import WaterGlass from './WaterGlass.jsx';
import './water.scss';

const MAX_GLASSES = 30;

export default function WaterCard() {
  const { today, days, prefs, updateDay } = usePlanner();
  const { water } = dayOf(days, today);
  const goal = prefs.waterGoal;
  const reached = water >= goal;

  return (
    <section className="ui-card water" aria-labelledby="water-title">
      <WaterGlass fill={Math.min(1, water / goal)} reached={reached} />
      <div className="water__side">
        <h2 id="water-title" className="ui-card__title">
          Water
        </h2>
        <p className="water__count" aria-live="polite">
          <strong>{water}</strong> of {goal}
        </p>
        <p className="u-text-sm u-soft">{reached ? 'Goal reached. Well watered.' : `${goal - water} more ${goal - water === 1 ? 'glass' : 'glasses'} to go`}</p>
        <div className="water__actions">
          <button type="button" className="ui-btn ui-btn--icon" aria-label="Take away a glass" disabled={!water} onClick={() => updateDay({ water: water - 1 })}>
            <Icon name="minus" />
          </button>
          <button type="button" className="ui-btn water__add" aria-label="Add a glass" disabled={water >= MAX_GLASSES} onClick={() => updateDay({ water: water + 1 })}>
            <Icon name="drop" />
            Add
          </button>
        </div>
      </div>
    </section>
  );
}
