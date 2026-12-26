// One record per day: water, mood, energy, a note, and what the Pomodoro added.
const EMPTY = { water: 0, mood: null, energy: null, note: '', focusMin: 0, pomos: 0 };

/** The record for a day; days nobody touched read as empty. */
export const dayOf = (days, day) => ({ ...EMPTY, ...days[day] });

export const MOODS = [
  { value: 1, label: 'Rough' },
  { value: 2, label: 'Low' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Great' },
];

/** Light of the pond for a time given in minutes since midnight. */
export function moodOfDay(minutes) {
  const hour = minutes / 60;
  if (hour >= 5 && hour < 10) return 'dawn';
  if (hour >= 10 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}
