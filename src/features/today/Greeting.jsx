import { streakOf } from '../../lib/habits.js';
import { formatDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import { Segmented } from '../../ui/Controls.jsx';
import Icon from '../../ui/Icon.jsx';
import Ring from '../../ui/Ring.jsx';
import Flower from '../scene/Flower.jsx';
import Scene from '../scene/Scene.jsx';
import { LIGHTS } from '../settings/SettingsDialog.jsx';

const partOfDay = (now) => {
  if (now >= 5 * 60 && now < 12 * 60) return 'morning';
  return now >= 12 * 60 && now < 18 * 60 ? 'afternoon' : 'evening';
};

/** One warm line that knows how the day is going. */
function warmLine({ done, total, open }, part) {
  const left = total - done;
  if (!total) return 'A clear day. Add one small thing, or simply enjoy the view.';
  if (!left) return 'Everything is in bloom. The rest of the day is yours.';
  if (!done) return part === 'evening' ? 'There is still time for one small thing.' : 'Everything is still in bud. Open the first flower when you are ready.';
  if (left === 1) return `Just one left: ${open[0]}.`;
  return done >= left ? 'More than halfway. Look at it bloom.' : 'A gentle start. One small thing at a time.';
}

/** The longest running streak and the habit it belongs to. */
function bestStreak(habits, log, today) {
  return habits.reduce(
    (best, habit) => {
      const days = streakOf(log, habit, today);
      return days > best.days ? { days, name: habit.name } : best;
    },
    { days: 0, name: '' }
  );
}

const inDays = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;

export default function Greeting() {
  const { today, now, mood, habits, habitLog, items, prefs, setPrefs } = usePlanner();
  const part = partOfDay(now);
  const name = prefs.name.trim();
  const best = bestStreak(habits, habitLog, today);

  return (
    <header className="hello">
      <div className="hello__scene">
        <Scene light={mood} blooms={items.done} buds={items.total} />
      </div>
      <div className="hello__words">
        <p className="hello__date">
          {formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}
          {best.days > 0 && (
            <span className="hello__streak-small u-hide-above-md">
              <Icon name="flame" />
              {inDays(best.days)}
            </span>
          )}
        </p>
        <h1 className="hello__title">
          Good {part}
          {name && `, ${name}`}
        </h1>
        <p className="hello__line">{warmLine(items, part)}</p>
      </div>

      <div className="hello__bar">
        <div className="hello__bloom">
          <Ring value={items.total ? items.done / items.total : 0} size={48} stroke={4}>
            <Flower className="hello__flower" kind={0} open={items.done > 0} />
          </Ring>
          <p className="hello__pairing">
            <strong>
              {items.done} of {items.total}
            </strong>
            <span>in bloom</span>
          </p>
        </div>
        <Segmented label="Light on the pond" options={LIGHTS} value={prefs.time} onChange={(time) => setPrefs({ time })} />
        <div className="hello__streak u-hide-below-md">
          <Icon name="flame" className={best.days ? 'hello__flame' : 'u-faint'} />
          <p className="hello__pairing">
            <strong>{best.days ? inDays(best.days) : 'Day one'}</strong>
            <span className="u-truncate">{best.name || 'a streak starts here'}</span>
          </p>
        </div>
      </div>
    </header>
  );
}
