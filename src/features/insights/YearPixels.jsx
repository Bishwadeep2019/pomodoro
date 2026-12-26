import { MOODS, dayOf } from '../../lib/days.js';
import { formatDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import Icon from '../../ui/Icon.jsx';
import { useCells } from './useCells.jsx';
import { duration, longDay, monthsOf, moodLabel, plural } from './week.js';

const DATES = Array.from({ length: 31 }, (_, i) => i + 1);
const LABELLED = new Set([1, 5, 10, 15, 20, 25, 30]);

/** One square for each day of the year in the colour of its mood. Months are rows, or columns on phones. */
export default function YearPixels({ year }) {
  const { days, today, prefs } = usePlanner();
  const months = monthsOf(year);
  const past = months.flat().filter((day) => day <= today);
  const count = (list, value) => list.filter((day) => days[day]?.mood === value).length;
  const noted = past.filter((day) => days[day]?.mood).length;

  const { groupProps, cellProps, tip } = useCells((day) => {
    const d = dayOf(days, day);
    return {
      title: longDay(day),
      rows: [
        ['Mood', moodLabel(d.mood) || 'Not noted'],
        ...(d.energy !== null ? [['Energy', `${d.energy} of 100`]] : []),
        ...(d.water ? [['Water', `${d.water} of ${prefs.waterGoal}`]] : []),
        ...(d.focusMin ? [['Focus', duration(d.focusMin)]] : []),
      ],
      text: d.note,
    };
  }, past.at(-1));

  return (
    <section className="ui-card insights__year" aria-labelledby="ins-year">
      <div className="ui-card__head">
        <h2 id="ins-year" className="ui-card__title">
          {year} in pixels
        </h2>
        <span className="ui-card__meta">{noted ? `${plural(noted, 'day')} noted` : 'No days noted yet'}</span>
      </div>
      <div className={`year ${noted ? '' : 'year--empty'}`}>
        <div className="year__grid" role="group" aria-label={`Mood for each day of ${year}. Use the arrow keys to move.`} {...groupProps}>
          {DATES.map((date) => (
            <span key={date} className="year__date" style={{ '--d': date }} aria-hidden="true">
              {LABELLED.has(date) ? date : ''}
            </span>
          ))}
          {months.map((list, m) => (
            <div key={list[0]} className="year__month" role="group" aria-label={formatDay(list[0], { month: 'long' })}>
              <span className="year__label" style={{ '--m': m + 1 }} aria-hidden="true">
                {formatDay(list[0], { month: 'short' }).slice(0, 3)}
              </span>
              {list.map((day, i) => {
                const place = { '--m': m + 1, '--d': i + 1 };
                if (day > today) return <i key={day} className="year__day year__day--future" style={place} />;
                const mood = days[day]?.mood;
                return <i key={day} className={`year__day ${mood ? `mood-${mood}` : ''} ${day === today ? 'is-today' : ''}`} style={place} {...cellProps(day)} />;
              })}
            </div>
          ))}
        </div>
        <div className="year__side">
          {!noted && <p className="u-text-sm u-soft">Each day you note a mood on Today fills one square. In a year it becomes a picture.</p>}
          <ul className="legend legend--mood" aria-label="Days by mood">
            {[...MOODS].reverse().map(({ value, label }) => (
              <li key={value}>
                <i className={`year__day mood-${value}`} />
                {label}
                <strong>{count(past, value)}</strong>
              </li>
            ))}
            <li>
              <i className="year__day" />
              Not noted
              <strong>{past.length - noted}</strong>
            </li>
          </ul>
        </div>
      </div>
      {noted > 0 && (
        <details className="numbers">
          <summary>
            <Icon name="right" />
            Months in numbers
          </summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Month</th>
                {MOODS.map((m) => (
                  <th key={m.value} scope="col">
                    {m.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months
                .filter((list) => list[0] <= today)
                .map((list) => (
                  <tr key={list[0]}>
                    <th scope="row">{formatDay(list[0], { month: 'short' })}</th>
                    {MOODS.map((m) => (
                      <td key={m.value}>{count(list, m.value)}</td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </details>
      )}
      {tip}
    </section>
  );
}
