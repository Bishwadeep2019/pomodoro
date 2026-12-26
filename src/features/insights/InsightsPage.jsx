import { useState } from 'react';
import { addDays, formatDay, weekOf } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import Icon from '../../ui/Icon.jsx';
import DayBars from './DayBars.jsx';
import Empty from './Empty.jsx';
import HabitMatrix from './HabitMatrix.jsx';
import MoodChart from './MoodChart.jsx';
import YearPixels from './YearPixels.jsx';
import { duration, longDay, moodLabel, plural, rangeLabel, readWeek, summarize } from './week.js';
import './insights.scss';

function WeekPicker({ week, today, onPick }) {
  const current = week.includes(today);
  return (
    <div className="insights__picker" role="group" aria-label="Week">
      {!current && (
        <button type="button" className="ui-btn" onClick={() => onPick(null)}>
          This week
        </button>
      )}
      <div className="ui-surface insights__week">
        <button type="button" className="ui-btn ui-btn--quiet ui-btn--icon" aria-label="Previous week" onClick={() => onPick(addDays(week[0], -7))}>
          <Icon name="left" />
        </button>
        <strong aria-live="polite">{rangeLabel(week)}</strong>
        <button
          type="button"
          className="ui-btn ui-btn--quiet ui-btn--icon"
          aria-label="Next week"
          disabled={current}
          onClick={() => onPick(addDays(week[0], 7))}
        >
          <Icon name="right" />
        </button>
      </div>
    </div>
  );
}

function WaterCard({ data }) {
  const { prefs } = usePlanner();
  const goal = prefs.waterGoal;
  const reached = data.list.filter((d) => d.water >= goal).length;
  return (
    <section className="ui-card" aria-labelledby="ins-water">
      <div className="ui-card__head">
        <h2 id="ins-water" className="ui-card__title">
          Water
        </h2>
        {data.water > 0 && <span className="ui-card__meta">Goal reached on {plural(reached, 'day')}</span>}
      </div>
      {data.water ? (
        <DayBars
          list={data.list}
          field="water"
          goal={goal}
          goalLabel={`Glasses a day. The dashed line is your goal of ${goal}.`}
          label="Glasses of water by day"
          tone="water"
          isKnown={(d) => d.noted}
          current={data.current}
          describe={(d) => ({ title: longDay(d.day), rows: [['Water', d.future ? 'Still to come' : !d.noted ? 'Not noted' : `${d.water} of ${plural(goal, 'glass', 'glasses')}`]] })}
        />
      ) : (
        <Empty icon="drop" text={data.current ? 'No water counted yet this week. Tap the glass on Today after your next drink.' : 'No water was counted this week.'} />
      )}
    </section>
  );
}

function FocusCard({ data }) {
  return (
    <section className="ui-card" aria-labelledby="ins-focus">
      <div className="ui-card__head">
        <h2 id="ins-focus" className="ui-card__title">
          Focus
        </h2>
        {data.focusMin > 0 && (
          <span className="ui-card__meta">
            {duration(data.focusMin)} in {plural(data.pomos, 'pomodoro')}
          </span>
        )}
      </div>
      {data.focusMin ? (
        <DayBars
          list={data.list}
          field="focusMin"
          goalLabel="Minutes a day, from finished work sessions."
          label="Focus minutes by day"
          tone="focus"
          current={data.current}
          describe={(d) => ({
            title: longDay(d.day),
            rows: d.future
              ? [['Focus', 'Still to come']]
              : [
                  ['Focus', duration(d.focusMin)],
                  ['Pomodoros', d.pomos],
                ],
          })}
        />
      ) : (
        <Empty icon="focus" text={data.current ? 'No focus time yet this week. Finish one Pomodoro and its minutes land here.' : 'No focus sessions were finished this week.'} />
      )}
    </section>
  );
}

/** The same figures as the charts, as plain text. */
function WeekNumbers({ data }) {
  const none = '–';
  return (
    <details className="ui-card numbers insights__numbers">
      <summary>
        <Icon name="right" />
        The week in numbers
      </summary>
      <table>
        <thead>
          <tr>
            {['Day', 'Habits', 'Mood', 'Energy', 'Water', 'Focus', 'Pomos'].map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.list.map((d) => (
            <tr key={d.day}>
              <th scope="row">{formatDay(d.day, { weekday: 'short' })}</th>
              <td>{d.kept || d.due ? `${d.kept}/${d.due}` : none}</td>
              <td>{moodLabel(d.mood) || none}</td>
              <td>{d.energy ?? none}</td>
              <td>{d.noted ? d.water : none}</td>
              <td>{d.future ? none : `${d.focusMin} min`}</td>
              <td>{d.future ? none : d.pomos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** An honest look back at a week, and the year in moods. */
export default function InsightsPage() {
  const { today, days, habits, habitLog, tasks } = usePlanner();
  const [picked, setPicked] = useState(null); // Monday of the chosen week; null follows today
  const week = weekOf(picked ?? today);
  const data = readWeek({ week, today, days, habits, habitLog, tasks });
  const pick = (day) => setPicked(day && !weekOf(today).includes(day) ? day : null);

  return (
    <main className="page insights">
      <header className="page__head insights__head">
        <h1 className="page__title">Insights</h1>
        <WeekPicker week={week} today={today} onPick={pick} />
      </header>
      <div className="insights__grid">
        <p className="ui-card insights__summary">{summarize(data)}</p>
        <HabitMatrix week={week} />
        <MoodChart list={data.list} current={data.current} />
        <WaterCard data={data} />
        <FocusCard data={data} />
        <WeekNumbers data={data} />
        <YearPixels year={Number((data.current ? today : week[6]).slice(0, 4))} />
      </div>
    </main>
  );
}
