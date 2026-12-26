import { isDone, isDue, valueOn } from '../../lib/habits.js';
import { tasksForDay } from '../../lib/tasks.js';

const POMO_MIN = 30; // a work session and its break
const SHORT_MIN = 10; // a habit that is only ticked off
const MIN_GAP = 30; // shorter gaps are not worth a label

const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const clock = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** Tasks and habits of the day that have a time, earliest first. */
export function timedEntries({ tasks, habits, habitLog, today }) {
  const fromTasks = tasksForDay(tasks, today, today)
    .filter((t) => t.time)
    .map((t) => ({ key: t.id, kind: 'task', item: t, title: t.title, time: t.time, done: t.status === 'done', length: Math.max(1, t.pomos - t.donePomos) * POMO_MIN }));
  const fromHabits = habits
    .filter((h) => h.time && isDue(h, today))
    .map((h) => {
      const value = valueOn(habitLog, h, today);
      return { key: h.id, kind: 'habit', item: h, title: h.name, time: h.time, value, done: isDone(habitLog, h, today), length: h.kind === 'time' ? Math.max(0, h.target - value) : SHORT_MIN };
    });
  return [...fromTasks, ...fromHabits].map((e) => ({ ...e, start: minutes(e.time) })).sort((a, b) => a.start - b.start);
}

/**
 * Rows to draw, from top to bottom: { type: 'entry' }, { type: 'now' } and { type: 'gap' }.
 * Free time is only named from now on; free time that has passed helps nobody.
 */
export function buildRows(entries, now) {
  const rows = [];
  let busyUntil = 0;
  let placed = false;
  for (const entry of entries) {
    if (!placed && entry.start > now) {
      const free = busyUntil <= now && entry.start - now >= MIN_GAP;
      rows.push({ type: 'now', key: 'now', until: free ? entry.time : '' });
      placed = true;
      if (busyUntil > now && entry.start - busyUntil >= MIN_GAP) rows.push({ type: 'gap', key: `gap-${entry.key}`, until: entry.time });
    } else if (placed && entry.start - busyUntil >= MIN_GAP) {
      rows.push({ type: 'gap', key: `gap-${entry.key}`, until: entry.time });
    }
    rows.push({ type: 'entry', ...entry });
    busyUntil = Math.max(busyUntil, entry.done ? 0 : entry.start + entry.length, placed ? entry.start : 0);
  }
  if (!placed) rows.push({ type: 'now', key: 'now', last: true });
  return rows;
}
