import { useMemo } from 'react';
import { cleanHabits, cleanLog, loadHabits, normalizeHabit } from '../lib/habits.js';
import { useSaved } from './useSaved.js';

/** Habits, their log, and every change that can be made to them. */
export function useHabits() {
  const [habits, setHabits] = useSaved('habits', [], { load: loadHabits, clean: cleanHabits });
  const [log, setLog] = useSaved('habit-log', {}, { clean: cleanLog });

  const actions = useMemo(
    () => ({
      add: (fields) => setHabits((list) => [...list, normalizeHabit(fields)]),
      update: (id, fields) => setHabits((list) => list.map((h) => (h.id === id ? normalizeHabit({ ...h, ...fields }) : h))),
      remove: (id) => setHabits((list) => list.filter((h) => h.id !== id)),
      restore: (habit, index) => setHabits((list) => [...list.slice(0, index), habit, ...list.slice(index)]),
      setValue: (id, day, value) =>
        setLog((all) => ({ ...all, [day]: { ...all[day], [id]: Math.max(0, Math.min(99999, Math.round(value))) } })),
      addValue: (id, day, amount) =>
        setLog((all) => ({ ...all, [day]: { ...all[day], [id]: Math.min(99999, (all[day]?.[id] ?? 0) + amount) } })),
      removeSamples: () => setHabits((list) => list.filter((h) => !h.sample)),
      clear: () => {
        setHabits([]);
        setLog({});
      },
    }),
    [setHabits, setLog]
  );

  return { habits, log, ...actions };
}
