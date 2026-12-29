import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { playBell, unlockAudio } from '../lib/audio.js';
import { playCrackers } from '../lib/crackers.js';
import { cleanDays, dayOf, moodOfDay } from '../lib/days.js';
import { isDone, isDue } from '../lib/habits.js';
import { loadPlan } from '../lib/plan.js';
import { asRecord, clearStorage, watchStorage } from '../lib/storage.js';
import { tasksForDay } from '../lib/tasks.js';
import { clearVision, removeVisionSamples } from '../lib/visionStore.js';
import { useRoute } from '../app/useRoute.js';
import { useHabits } from './useHabits.js';
import { useNow } from './useNow.js';
import { usePomodoro } from './usePomodoro.js';
import { useSaved } from './useSaved.js';
import { useTasks } from './useTasks.js';

const NOTICE_MS = 7000;
export const DEFAULT_PREFS = { name: '', time: 'auto', waterGoal: 8 };
const LIGHTS = ['auto', 'dawn', 'day', 'dusk', 'night'];
const cleanPrefs = (saved) => {
  const p = { ...DEFAULT_PREFS, ...asRecord(saved) };
  return {
    name: typeof p.name === 'string' ? p.name : '',
    time: LIGHTS.includes(p.time) ? p.time : 'auto',
    waterGoal: Number.isInteger(p.waterGoal) && p.waterGoal >= 1 && p.waterGoal <= 20 ? p.waterGoal : DEFAULT_PREFS.waterGoal,
  };
};

const PlannerContext = createContext(null);
const FocusContext = createContext(null);
const ShellContext = createContext(null);

/** Tasks, habits, the day and app actions. Does not change on clock ticks. */
export const usePlanner = () => useContext(PlannerContext);
/** The Pomodoro. Changes four times a second while it runs. */
export const useFocus = () => useContext(FocusContext);
/** Overlays and celebrations; only the shell needs it. */
export const useShell = () => useContext(ShellContext);

export function Provider({ children }) {
  const [route, go] = useRoute();
  const { today, now } = useNow();
  const taskStore = useTasks();
  const habitStore = useHabits();
  const [days, setDays] = useSaved('days', {}, { clean: cleanDays });
  const [prefs, setPrefsState] = useSaved('prefs', DEFAULT_PREFS, { clean: cleanPrefs });

  const [starting, setStarting] = useState(null); // item shown in the start dialog
  const [panel, setPanel] = useState(null); // 'quickadd' | 'settings' | null
  const [notice, setNotice] = useState(null); // { id, text, undo }
  const [announcement, announce] = useState('');
  const [fireworks, setFireworks] = useState(null); // { id, x, y }
  const [petals, setPetals] = useState(null);

  const { tasks } = taskStore;
  const { habits, log: habitLog } = habitStore;

  // ---- what counts towards today -------------------------------------------------
  const items = useMemo(() => {
    const due = habits.filter((h) => isDue(h, today));
    const list = tasksForDay(tasks, today, today);
    const open = [...due.filter((h) => !isDone(habitLog, h, today)).map((h) => h.name), ...list.filter((t) => t.status !== 'done').map((t) => t.title)];
    const total = due.length + list.length;
    return { total, done: total - open.length, open };
  }, [habits, habitLog, tasks, today]);

  const notify = (text, undo) => setNotice({ id: Date.now(), text, undo });
  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(id);
  }, [notice]);

  useEffect(() => watchStorage(() => notify("This browser can't save right now. New changes will be lost when you close the page.")), []);

  const patchDay = (change) => setDays((all) => ({ ...all, [today]: { ...dayOf(all, today), ...change(dayOf(all, today)) } }));

  // ---- the Pomodoro ------------------------------------------------------------------
  const focus = usePomodoro({
    announce,
    onSession: (minutes) => patchDay((d) => ({ focusMin: d.focusMin + minutes, pomos: d.pomos + 1 })),
    onLinked: (link, minutes) => {
      if (link.kind === 'task') taskStore.addPomo(link.id);
      else habitStore.addValue(link.id, today, minutes);
    },
  });
  const isLinked = (kind, id) => focus.link?.kind === kind && focus.link.id === id;
  const letGo = () => {
    if (focus.release() && route === 'focus') go('today');
  };

  /** Firecrackers for a task, petals for a habit, and always fireworks for the last one of the day. */
  const celebrate = (kind, point) => {
    const last = items.total > 0 && items.done + 1 >= items.total;
    const spark = { id: Date.now(), x: window.innerWidth / 2, y: window.innerHeight / 2, ...point };
    unlockAudio();
    if (kind === 'habit') setPetals(spark);
    if (kind === 'task' || last) setFireworks({ ...spark, grand: last });
    if (!focus.soundOn) return;
    if (kind === 'task' || last) playCrackers({ grand: last });
    else playBell();
  };
  const doneText = (title) => (items.done + 1 >= items.total ? `Done: ${title}. That was everything for today!` : `Done: ${title}. A lotus opened.`);

  // ---- actions; rebuilt every render, but handed out through stable wrappers --------------
  const latest = useRef({});
  latest.current = {
    go,
    notify,
    addTask: (fields) => taskStore.add({ day: today, ...fields }),
    updateTask: taskStore.update,
    completeTask: (task, point) => {
      celebrate('task', point);
      if (isLinked('task', task.id)) letGo();
      taskStore.complete(task.id);
      notify(doneText(task.title), () => (task.status === 'doing' ? taskStore.start(task.id) : taskStore.reopen(task.id)));
    },
    moveTaskBack: (task) => {
      if (isLinked('task', task.id)) letGo();
      taskStore.reopen(task.id);
      setNotice(null); // its Undo would no longer make sense
    },
    deleteTask: (task) => {
      const index = tasks.findIndex((t) => t.id === task.id);
      if (isLinked('task', task.id)) focus.unlink();
      taskStore.remove(task.id);
      notify(`Deleted: ${task.title}.`, () => taskStore.restore(task, index));
    },

    addHabit: habitStore.add,
    updateHabit: habitStore.update,
    deleteHabit: (habit) => {
      const index = habits.findIndex((h) => h.id === habit.id);
      if (isLinked('habit', habit.id)) focus.unlink();
      habitStore.remove(habit.id);
      notify(`Deleted: ${habit.name}.`, () => habitStore.restore(habit, index));
    },
    setHabitValue: (habit, value, point) => {
      const before = isDone(habitLog, habit, today);
      habitStore.setValue(habit.id, today, value);
      if (!before && value >= habit.target) {
        celebrate('habit', point);
        if (isLinked('habit', habit.id)) letGo();
        announce(`${habit.name} done.`);
      }
    },

    updateDay: (fields) => patchDay(() => fields),
    setPrefs: (fields) => setPrefsState((p) => ({ ...DEFAULT_PREFS, ...p, ...fields })),

    /** Open the "how do you want to work on it" dialog for a task or a habit. */
    startItem: ({ kind, id }) => {
      if (isLinked(kind, id) && focus.status !== 'idle') {
        go('focus');
        return;
      }
      const task = kind === 'task' && tasks.find((t) => t.id === id);
      const habit = kind === 'habit' && habits.find((h) => h.id === id);
      if (task) setStarting({ kind, id, title: task.title, rounds: Math.max(1, task.pomos - task.donePomos), plain: task.status === 'todo' });
      if (habit) {
        const left = Math.max(1, habit.target - (habitLog[today]?.[id] ?? 0));
        setStarting({ kind, id, title: habit.name, minutes: left, plain: false });
      }
    },
    openQuickAdd: () => setPanel('quickadd'),
    openSettings: () => setPanel('settings'),
    removeSamples: () => {
      const linked = focus.link && [...tasks, ...habits].find((x) => x.id === focus.link.id);
      if (linked?.sample) focus.unlink();
      taskStore.removeSamples();
      habitStore.removeSamples();
      removeVisionSamples();
      notify('Samples removed.');
    },
  };
  const names = Object.keys(latest.current).join(' ');
  const actions = useMemo(
    () => Object.fromEntries(names.split(' ').map((name) => [name, (...args) => latest.current[name](...args)])),
    [names]
  );

  const pickedMood = prefs.time && prefs.time !== 'auto' ? prefs.time : null;
  const mood = pickedMood ?? moodOfDay(now);
  const link = focus.link;
  const planner = useMemo(
    () => ({ route, today, now, tasks, habits, habitLog, days, prefs: { ...DEFAULT_PREFS, ...prefs }, mood, items, link, ...actions }),
    [route, today, now, tasks, habits, habitLog, days, prefs, mood, items, link, actions]
  );

  const theme = route === 'focus' ? (focus.isBreak ? 'rest' : 'work') : mood;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const page = getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', page);
  }, [theme]);

  const shell = {
    theme,
    starting,
    panel,
    notice,
    announcement,
    fireworks,
    petals,
    sampleCount: tasks.filter((t) => t.sample).length + habits.filter((h) => h.sample).length,
    closeStarting: () => setStarting(null),
    closePanel: () => setPanel(null),
    closeNotice: () => setNotice(null),
    startWithPomodoro: (sessionPlan) => {
      const { kind, id } = starting;
      if (focus.link?.kind === 'task' && focus.link.id !== id) taskStore.stop(focus.link.id);
      if (kind === 'task') taskStore.start(id);
      focus.beginFor({ kind, id }, sessionPlan);
      setStarting(null);
      go('focus');
    },
    justStart: () => {
      taskStore.start(starting.id);
      setStarting(null);
    },
    myPlan: starting ? loadPlan() : null,
    clearAll: () => {
      clearStorage();
      clearVision();
      focus.clear();
      taskStore.clear();
      habitStore.clear();
      setDays({});
      setPrefsState(DEFAULT_PREFS);
      setPanel(null);
      notify('All data cleared.');
    },
  };

  return (
    <PlannerContext.Provider value={planner}>
      <FocusContext.Provider value={focus}>
        <ShellContext.Provider value={shell}>{children}</ShellContext.Provider>
      </FocusContext.Provider>
    </PlannerContext.Provider>
  );
}
