// Figures for the Insights page. Everything comes from what was logged; nothing is filled in.
import { MOODS, dayOf } from '../../lib/days.js';
import { isDone, isDue, streakOf, valueOn } from '../../lib/habits.js';
import { addDays, dayKey, formatDay } from '../../lib/tasks.js';

export const moodLabel = (value) => MOODS.find((m) => m.value === value)?.label ?? '';
export const longDay = (day) => formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' });
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** 135 → "2 h 15 min", kept on one line */
export function duration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' ').replaceAll(' ', '\u00a0');
}

/** "21 – 27 December 2026", with the month or year repeated only when it changes. */
export function rangeLabel(week) {
  const [from, to] = [week[0], week[6]];
  const same = (n) => from.slice(0, n) === to.slice(0, n);
  const start = formatDay(from, { day: 'numeric', ...(!same(7) && { month: 'short' }), ...(!same(4) && { year: 'numeric' }) });
  return `${start} – ${formatDay(to, { day: 'numeric', month: same(7) ? 'long' : 'short', year: 'numeric' })}`;
}

// ---- habits ------------------------------------------------------------------------
export const STATES = {
  done: 'Done',
  part: 'Partly done',
  missed: 'Missed',
  open: 'Still to come',
  off: 'Not due',
};

/** What to show for a habit on a day. Days before the habit existed never count as missed. */
export function stateOn(log, habit, day, today) {
  const value = valueOn(log, habit, day);
  if (isDone(log, habit, day)) return 'done';
  if (value > 0) return 'part';
  if (!isDue(habit, day) || day < habit.created) return 'off';
  return day >= today ? 'open' : 'missed';
}

/** The longest run of due days that were done, up to today. */
export function bestStreak(log, habit, today) {
  const first = Object.keys(log)
    .filter((day) => log[day]?.[habit.id])
    .sort()[0];
  let best = streakOf(log, habit, today);
  let run = 0;
  for (let day = first; day && day <= today; day = addDays(day, 1)) {
    if (!isDue(habit, day)) continue;
    run = isDone(log, habit, day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

// ---- the week ------------------------------------------------------------------------
export function readWeek({ week, today, days, habits, habitLog, tasks }) {
  const list = week.map((day) => {
    const states = habits.map((h) => stateOn(habitLog, h, day, today));
    const count = (...names) => states.filter((s) => names.includes(s)).length;
    return {
      ...dayOf(days, day),
      day,
      future: day > today,
      noted: Boolean(days[day]),
      kept: count('done'),
      // today only counts what is finished: the rest of it is not over yet
      due: day === today ? count('done') : count('done', 'part', 'missed'),
    };
  });
  const sum = (key) => list.reduce((total, d) => total + d[key], 0);
  return {
    list,
    kept: sum('kept'),
    due: sum('due'),
    focusMin: sum('focusMin'),
    pomos: sum('pomos'),
    water: sum('water'),
    tasksDone: tasks.filter((t) => t.status === 'done' && t.doneOn >= week[0] && t.doneOn <= week[6]).length,
    current: week.includes(today),
  };
}

const join = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]);

/** One plain sentence about the week. */
export function summarize({ list, kept, due, focusMin, tasksDone, water, current }) {
  const parts = [
    kept > 0 && `kept ${kept} of ${plural(due, 'habit')}`,
    tasksDone > 0 && `finished ${plural(tasksDone, 'task')}`,
    focusMin > 0 && `focused for ${duration(focusMin)}`,
  ].filter(Boolean);
  if (!parts.length && water > 0) parts.push(`drank ${plural(water, 'glass', 'glasses')} of water`);

  const moods = list.filter((d) => d.mood);
  const top = Math.max(0, ...moods.map((d) => d.mood));
  const best = moods.filter((d) => d.mood === top);
  const brightest = moods.length > 1 && best.length === 1 && top > 3 ? `${formatDay(best[0].day, { weekday: 'long' })} felt best` : '';

  if (parts.length) return `${current ? 'So far this week you' : 'You'} ${join(parts)}${brightest && `, and ${brightest}`}.`;
  if (brightest) return `${brightest}${current ? ' so far' : ''}.`;
  if (moods.length) return `You noted your mood on ${plural(moods.length, 'day')}${current ? ' so far' : ''}.`;
  return current ? 'A fresh week. Whatever you finish or note down on Today shows up here.' : 'Nothing was written down this week.';
}

// ---- the year --------------------------------------------------------------------------
/** Twelve lists of day keys. */
export const monthsOf = (year) =>
  Array.from({ length: 12 }, (_, month) =>
    Array.from({ length: new Date(year, month + 1, 0).getDate() }, (__, i) => dayKey(new Date(year, month, i + 1)))
  );
