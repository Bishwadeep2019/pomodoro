import { useCallback, useEffect, useMemo, useState } from 'react';
import { dayKey, loadTasks, makeTask, saveTasks } from '../lib/tasks.js';

/** The planner's task list and every change that can be made to it. */
export function useTasks() {
  const [tasks, setTasks] = useState(loadTasks);
  useEffect(() => saveTasks(tasks), [tasks]);

  const patch = useCallback(
    (id, change) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...change(t) } : t))),
    []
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
    [patch]
  );

  return { tasks, ...actions };
}
