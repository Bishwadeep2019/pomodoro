import { useCallback, useMemo } from 'react';
import { cleanTasks, dayKey, loadTasks, makeTask } from '../lib/tasks.js';
import { useSaved } from './useSaved.js';

/** The planner's task list and every change that can be made to it. */
export function useTasks() {
  const [tasks, setTasks] = useSaved('tasks', [], { load: loadTasks, clean: cleanTasks });

  const patch = useCallback(
    (id, change) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...change(t) } : t))),
    [setTasks]
  );

  const actions = useMemo(
    () => ({
      add: (fields) => setTasks((list) => [...list, makeTask(fields)]),
      update: (id, fields) => patch(id, () => fields),
      remove: (id) => setTasks((list) => list.filter((t) => t.id !== id)),
      restore: (task, index) => setTasks((list) => [...list.slice(0, index), task, ...list.slice(index)]),
      start: (id) => patch(id, () => ({ status: 'doing', doneOn: null })),
      stop: (id) => patch(id, (t) => (t.status === 'doing' ? { status: 'todo' } : {})),
      complete: (id) => patch(id, () => ({ status: 'done', doneOn: dayKey() })),
      reopen: (id) => patch(id, () => ({ status: 'todo', doneOn: null })),
      addPomo: (id) => patch(id, (t) => ({ donePomos: t.donePomos + 1 })),
      removeSamples: () => setTasks((list) => list.filter((t) => !t.sample)),
      clear: () => setTasks([]),
    }),
    [patch, setTasks]
  );

  return { tasks, ...actions };
}
