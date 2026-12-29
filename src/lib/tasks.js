// Planner tasks (persisted) and the small date helpers they need.
import { readJson, writeJson } from './storage.js';

export const MAX_POMOS = 8;
const TITLE_MAX = 120;

// ---- dates: days are stored as local "YYYY-MM-DD" keys -------------------
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key, n) {
  const d = keyToDate(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/** The seven day keys (Monday first) of the week that contains `key`. */
export function weekOf(key) {
  const monday = addDays(key, -((keyToDate(key).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export const formatDay = (key, options) => keyToDate(key).toLocaleDateString('en-GB', options);

// ---- tasks -----------------------------------------------------------------
let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const clampPomos = (n) => Math.min(MAX_POMOS, Math.max(1, Math.round(Number(n)) || 1));

/** status: todo | doing | done. `pomos` is the estimate, `donePomos` the finished ones. */
export function makeTask({ title, day, time = '', pomos = 1, star = false, sample = false }) {
  return {
    id: newId(),
    title: title.trim().slice(0, TITLE_MAX),
    day,
    time,
    pomos: clampPomos(pomos),
    donePomos: 0,
    status: 'todo',
    doneOn: null,
    star,
    sample,
  };
}

const sampleTasks = (today) =>
  [
    { title: 'Tidy the desk and plan the day', day: today, time: '09:00', pomos: 1 },
    { title: 'Study one chapter, notes by hand', day: today, time: '10:30', pomos: 3, star: true },
    { title: 'Build one small feature', day: today, time: '14:00', pomos: 4, star: true },
    { title: 'Reply to messages', day: today, pomos: 1 },
    { title: 'Review what I learned', day: addDays(today, 1), time: '09:30', pomos: 2 },
  ].map((t) => makeTask({ ...t, sample: true }));

const STATUSES = ['todo', 'doing', 'done'];
const isDay = (day) => /^\d{4}-\d\d-\d\d$/.test(day) && dayKey(keyToDate(day)) === day;
const isTask = (t) => t && typeof t.id === 'string' && typeof t.title === 'string' && isDay(t.day);

/** The usable tasks in what was saved, with any damaged field put right. */
export const cleanTasks = (saved) =>
  (Array.isArray(saved) ? saved : []).filter(isTask).map((t) => ({
    ...t,
    time: /^\d\d:\d\d$/.test(t.time) ? t.time : '',
    pomos: clampPomos(t.pomos),
    donePomos: Math.max(0, Math.round(Number(t.donePomos)) || 0),
    status: STATUSES.includes(t.status) ? t.status : 'todo',
    doneOn: isDay(t.doneOn) ? t.doneOn : null,
  }));

/** Saved tasks, or the samples on the very first visit. */
export function loadTasks() {
  const saved = readJson('tasks', null);
  if (Array.isArray(saved)) return cleanTasks(saved);
  const samples = sampleTasks(dayKey());
  writeJson('tasks', samples);
  return samples;
}

export const isCarriedOver = (t, today) => t.day < today && t.status !== 'done';

/** Tasks for one day; today also gets unfinished older tasks and any finished today. */
export function tasksForDay(tasks, day, today) {
  return tasks
    .filter((t) => t.day === day || (day === today && (isCarriedOver(t, today) || t.doneOn === today)))
    .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
}
