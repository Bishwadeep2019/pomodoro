import { centerOf } from '../../lib/dom.js';
import { isDone, valueOn } from '../../lib/habits.js';
import { useFocus, usePlanner } from '../../state/Provider.jsx';
import { PomoDots } from '../../ui/Controls.jsx';

/** The task or habit this session belongs to, with the button that finishes it. */
export default function LinkedItem() {
  const { planComplete } = useFocus();
  const { link, tasks, habits, habitLog, today, completeTask, setHabitValue } = usePlanner();
  const task = link?.kind === 'task' && tasks.find((t) => t.id === link.id);
  const habit = link?.kind === 'habit' && habits.find((h) => h.id === link.id);
  if (!task && !habit) return null;

  return (
    <section className="ui-card u-flex u-gap-4">
      <div className="u-grow">
        <span className="ui-hint">{planComplete ? 'All rounds done. Is this finished?' : 'Working on'}</span>
        <p className="u-text-lg u-semibold focus__item">{task ? task.title : habit.name}</p>
      </div>
      {task && <PomoDots done={task.donePomos} total={task.pomos} />}
      {habit && (
        <span className="ui-badge">
          {valueOn(habitLog, habit, today)} of {habit.target} {habit.unit}
        </span>
      )}
      {task && (
        <button type="button" className="ui-btn ui-btn--sm" onClick={(e) => completeTask(task, centerOf(e.currentTarget))}>
          Mark done
        </button>
      )}
      {habit && !isDone(habitLog, habit, today) && (
        <button
          type="button"
          className="ui-btn ui-btn--sm"
          onClick={(e) => setHabitValue(habit, habit.target, centerOf(e.currentTarget))}
        >
          Mark done
        </button>
      )}
    </section>
  );
}
