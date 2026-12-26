import { isDone, isDue } from '../../lib/habits.js';
import { formatDay, weekOf } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import Ring from '../../ui/Ring.jsx';

/** This week at a glance: one small ring per day for the share of habits done. */
export default function WeekStrip() {
  const { today, habits, habitLog } = usePlanner();
  return (
    <ol className="habit-week" aria-label="Habits this week">
      {weekOf(today).map((day) => {
        const due = habits.filter((h) => isDue(h, day) && (h.created <= day || habitLog[day]?.[h.id] > 0));
        const done = due.filter((h) => isDone(habitLog, h, day)).length;
        const full = due.length > 0 && done === due.length;
        const text = `${formatDay(day, { weekday: 'long' })}: ${day > today ? 'still to come' : `${done} of ${due.length} done`}`;
        return (
          <li key={day} className={`habit-week__day ${day === today ? 'habit-week__day--today' : ''} ${full ? 'habit-week__day--full' : ''}`} title={text}>
            <span className="u-sr-only">{text}</span>
            <span aria-hidden="true">
              <Ring value={day > today || !due.length ? 0 : done / due.length} size={32} stroke={3} color="var(--accent-text)">
                {formatDay(day, { weekday: 'narrow' })}
              </Ring>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
