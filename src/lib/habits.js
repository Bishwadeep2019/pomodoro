import { addDays, dayKey, keyToDate } from './tasks.js';
import { asRecord, readJson, writeJson } from './storage.js';

export const TINTS = ['peach', 'butter', 'mint', 'sky', 'lilac', 'rose'];
export const HABIT_ICONS = ['leaf', 'book', 'dumbbell', 'moon', 'sun', 'pill', 'pen', 'walk', 'heart', 'code', 'music', 'brush'];
/** kind → what its number means */
export const KINDS = {
  check: { label: 'Once a day', unit: '' },
  count: { label: 'Count', unit: 'times' },
  time: { label: 'Minutes', unit: 'min' },
};
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const NAME_MAX = 60;

let counter = 0;
const newId = () => `h${Date.now().toString(36)}-${(counter++).toString(36)}`;
const clamp = (v, lo, hi, fallback) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : fallback);

/** Monday = 0 … Sunday = 6. */
export const weekday = (day) => (keyToDate(day).getDay() + 6) % 7;

/** Fills in and cleans up habit fields; used for new habits and for edits. */
export function normalizeHabit(h) {
  const kind = KINDS[h.kind] ? h.kind : 'check';
  const days = [...new Set(Array.isArray(h.days) ? h.days : EVERY_DAY)].filter((d) => EVERY_DAY.includes(d)).sort();
  return {
    id: h.id ?? newId(),
    name: String(h.name ?? '').trim().slice(0, NAME_MAX) || 'New habit',
    icon: HABIT_ICONS.includes(h.icon) ? h.icon : 'leaf',
    tint: TINTS.includes(h.tint) ? h.tint : 'mint',
    kind,
    target: kind === 'check' ? 1 : clamp(h.target, 1, 99999, 10),
    unit: kind === 'count' ? String(h.unit ?? 'times').trim().slice(0, 16) || 'times' : KINDS[kind].unit,
    step: kind === 'check' ? 1 : clamp(h.step, 1, 10000, kind === 'time' ? 5 : 1),
    days: days.length ? days : EVERY_DAY,
    time: /^\d\d:\d\d$/.test(h.time ?? '') ? h.time : '',
    created: h.created ?? dayKey(),
    sample: Boolean(h.sample),
  };
}

const samples = () =>
  [
    { name: 'Stretch', icon: 'leaf', tint: 'mint', kind: 'check', time: '07:30' },
    { name: 'Vitamins', icon: 'pill', tint: 'butter', kind: 'check' },
    { name: 'Deep work', icon: 'code', tint: 'peach', kind: 'time', target: 50 },
    { name: 'Read', icon: 'book', tint: 'sky', kind: 'count', target: 20, unit: 'pages', step: 5 },
    { name: 'Walk outside', icon: 'walk', tint: 'rose', kind: 'time', target: 20, time: '17:30' },
    { name: 'Phone away by ten', icon: 'moon', tint: 'lilac', kind: 'check', time: '22:00' },
  ].map((h) => normalizeHabit({ ...h, sample: true }));

/** The usable habits in what was saved. */
export const cleanHabits = (saved) => (Array.isArray(saved) ? saved : []).filter((h) => h && h.id).map(normalizeHabit);

/** Saved habits, or the samples on the very first visit. */
export function loadHabits() {
  const saved = readJson('habits', null);
  if (Array.isArray(saved)) return cleanHabits(saved);
  const first = samples();
  writeJson('habits', first);
  return first;
}

// ---- the log: { [day]: { [habitId]: value } } ---------------------------------
/** The log without anything that is not a number. */
export const cleanLog = (saved) =>
  Object.fromEntries(
    Object.entries(asRecord(saved)).map(([day, values]) => [
      day,
      Object.fromEntries(Object.entries(asRecord(values)).filter(([, v]) => Number.isFinite(v))),
    ])
  );

export const isDue = (habit, day) => habit.days.includes(weekday(day));
export const valueOn = (log, habit, day) => log[day]?.[habit.id] ?? 0;
export const isDone = (log, habit, day) => valueOn(log, habit, day) >= habit.target;

/** Due days in a row that were done. Today counts once done and never breaks the streak early. */
export function streakOf(log, habit, today) {
  let streak = 0;
  let day = today;
  for (let i = 0; i < 1000; i += 1, day = addDays(day, -1)) {
    if (!isDue(habit, day)) continue;
    if (isDone(log, habit, day)) streak += 1;
    else if (day !== today) break;
  }
  return streak;
}
