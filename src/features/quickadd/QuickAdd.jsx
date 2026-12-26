import { useEffect, useRef, useState } from 'react';
import { parseLine } from '../../lib/parseQuick.js';
import { formatDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import Dialog from '../../ui/Dialog.jsx';
import Icon from '../../ui/Icon.jsx';
import './quickadd.scss';

const EXAMPLES = ['Dentist tue 4pm', 'Gym every mon wed fri 7am', 'Read 20 pages daily', 'Buy flowers tomorrow', 'Write the report x3 !'];

/** Icon and tint for a new habit, from the first word that rings a bell. */
const LOOKS = [
  [/\b(?:read|book|study|chapter|learn)/i, 'book', 'sky'],
  [/\b(?:gym|lift|push|squat|train|work ?out|exercise)/i, 'dumbbell', 'peach'],
  [/\b(?:walk|run|jog|hike|steps)/i, 'walk', 'rose'],
  [/\b(?:sleep|bed|phone away)/i, 'moon', 'lilac'],
  [/\b(?:pill|vitamin|medicine|tablet)/i, 'pill', 'butter'],
  [/\b(?:write|journal|diary|notes)/i, 'pen', 'lilac'],
  [/\b(?:code|program)/i, 'code', 'peach'],
  [/\b(?:piano|guitar|music|sing|violin)/i, 'music', 'rose'],
  [/\b(?:draw|paint|sketch)/i, 'brush', 'butter'],
  [/\b(?:call|family|friend|mum|mom|dad)/i, 'heart', 'rose'],
];
const lookOf = (title) => {
  const [, icon = 'leaf', tint = 'mint'] = LOOKS.find(([words]) => words.test(title)) ?? [];
  return { icon, tint };
};
/** How much one tap adds. */
const stepOf = ({ habitKind, target }) => (habitKind === 'time' || target >= 20 ? 5 : 1);

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function daysText(days) {
  const key = days.join('');
  return { '0123456': 'Every day', '01234': 'Weekdays', 56: 'Weekends' }[key] ?? days.map((d) => WEEK[d]).join(', ');
}
const dayText = (day, today) => (day === today ? 'Today' : formatDay(day, { weekday: 'short', day: 'numeric', month: 'short' }));
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

let draft = ''; // closing by accident must not lose what was typed

/** What was understood, as small facts: [icon, text]. */
function factsOf(item, today) {
  if (item.kind === 'task') {
    return [
      ['calendar', dayText(item.day, today)],
      item.time && ['clock', item.time],
      item.pomos > 1 && ['focus', `${item.pomos} pomodoros`],
      item.star && ['starred', 'Starred'],
    ].filter(Boolean);
  }
  return [
    ['rotate', daysText(item.days)],
    item.time && ['clock', item.time],
    item.habitKind !== 'check' && ['sparkle', `${item.target} ${item.unit}`],
  ].filter(Boolean);
}

function Row({ item, today, onFlip }) {
  const isTask = item.kind === 'task';
  return (
    <li className="ui-tile quick__row">
      <button type="button" className="ui-chip quick__kind" onClick={onFlip} aria-label={`${item.title} is a ${item.kind}. Make it a ${isTask ? 'habit' : 'task'}`}>
        <Icon name={isTask ? 'check' : lookOf(item.title).icon} />
        {isTask ? 'Task' : 'Habit'}
      </button>
      <div className="u-grow">
        <p className="quick__title">{item.title}</p>
        <ul className="quick__facts">
          {factsOf(item, today).map(([icon, text]) => (
            <li key={icon}>
              <Icon name={icon} />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

/** One thought per line; each is shown as it was understood before anything is added. */
export default function QuickAdd({ onClose }) {
  const { today, now, addTask, addHabit, notify } = usePlanner();
  const [text, setText] = useState(draft);
  const [flipped, setFlipped] = useState({}); // line → the kind picked by hand

  const items = text
    .split('\n')
    .map((line) => parseLine(line, today, now, flipped[line.trim()]))
    .filter(Boolean);

  // the newest line stays in view while typing at the end
  const list = useRef(null);
  const shown = useRef(items.length);
  useEffect(() => {
    if (items.length > shown.current) list.current?.scrollTo({ top: list.current.scrollHeight });
    shown.current = items.length;
  }, [items.length]);

  const change = (value) => {
    draft = value;
    setText(value);
  };
  const addExample = (line) => {
    change(text.trim() ? `${text.trimEnd()}\n${line}` : line);
    document.querySelector('.quick__text')?.focus();
  };

  const submit = () => {
    if (!items.length) return;
    items.forEach((item) => {
      if (item.kind === 'task') {
        addTask({ title: item.title, day: item.day, time: item.time, pomos: item.pomos, star: item.star });
        return;
      }
      const { title, days, time, habitKind, target, unit } = item;
      addHabit({ name: title, days, time, kind: habitKind, target, unit, step: stepOf(item), ...lookOf(title) });
    });
    draft = '';
    const tasks = items.filter((i) => i.kind === 'task');
    const habits = items.filter((i) => i.kind === 'habit');
    const where = [...new Set(tasks.map((t) => t.day))].sort().map((d) => dayText(d, today).replace('Today', 'today'));
    const place = where.length > 2 ? `${where.length} days on the board` : `the board for ${where.join(' and ')}`;
    const said = [
      tasks.length && `${tasks.length === 1 ? tasks[0].title : count(tasks.length, 'task')} to ${place}`,
      habits.length && `${habits.length === 1 ? habits[0].title : count(habits.length, 'habit')} to your habits`,
    ].filter(Boolean);
    notify(`Added ${said.join(', and ')}.`);
    onClose();
  };

  return (
    <Dialog
      title="Quick add"
      text="Empty your head. One thought per line."
      width={600}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="ui-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="ui-btn ui-btn--primary" disabled={!items.length} onClick={submit}>
            {items.length ? `Add ${count(items.length, 'thing')}` : 'Add'}
            <kbd>Ctrl Enter</kbd>
          </button>
        </>
      }
    >
      <div
        className="quick"
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.nativeEvent.isComposing) return;
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          className="ui-textarea quick__text"
          data-autofocus
          rows={4}
          value={text}
          aria-label="Your thoughts, one per line"
          placeholder="dentist tue 4pm"
          onChange={(e) => change(e.target.value)}
        />
        {items.length ? (
          <div>
            <p className="ui-hint u-mb-2">Not right? Tap Task or Habit to switch it.</p>
            <ul ref={list} className="quick__list" aria-label="How each line was understood">
              {items.map((item, i) => (
                <Row
                  key={i}
                  item={item}
                  today={today}
                  onFlip={() => setFlipped((all) => ({ ...all, [item.source]: item.kind === 'task' ? 'habit' : 'task' }))}
                />
              ))}
            </ul>
          </div>
        ) : (
          <div className="quick__examples">
            <p className="u-text-sm u-soft">Days, times and repeats are picked up as you type. Tap one to try it.</p>
            <div className="u-flex u-wrap u-gap-2">
              {EXAMPLES.map((line) => (
                <button key={line} type="button" className="ui-chip" onClick={() => addExample(line)}>
                  {line}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
