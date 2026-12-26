import { centerOf } from '../../lib/dom.js';
import { isCarriedOver } from '../../lib/tasks.js';
import { useFocus, usePlanner } from '../../state/Provider.jsx';
import { formatClock } from '../../state/useCountdown.js';
import { Check, PomoDots } from '../../ui/Controls.jsx';
import Icon from '../../ui/Icon.jsx';

function IconButton({ icon, label, onClick, pressed }) {
  return (
    <button
      type="button"
      className="ui-btn ui-btn--quiet ui-btn--icon ui-btn--sm"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
    >
      <Icon name={icon} />
    </button>
  );
}

/** Its own component, so only this button redraws with the clock. */
function TimerClock() {
  return <span className="u-tabular u-gold">{formatClock(useFocus().remainingMs)}</span>;
}

/** One task on the board. Every drag has a matching button here. */
export default function TaskCard({ task, dragging, onPointerDown }) {
  const { today, link, startItem, completeTask, moveTaskBack, updateTask, deleteTask } = usePlanner();
  const done = task.status === 'done';
  const doing = task.status === 'doing';
  const linked = link?.kind === 'task' && link.id === task.id;
  const start = () => startItem({ kind: 'task', id: task.id });
  const finish = (el) => completeTask(task, centerOf(el));

  return (
    <li
      className={`ui-tile task task--${task.status} ${dragging ? 'task--dragging' : ''}`}
      onPointerDown={(e) => onPointerDown(e, task)}
    >
      <div className="u-flex u-start u-gap-3">
        <Check checked={done} label={`${task.title}, done`} onChange={(on, el) => (on ? finish(el) : moveTaskBack(task))} />
        <span className="task__title">{task.title}</span>
        <IconButton
          icon={task.star ? 'starred' : 'star'}
          label={task.star ? 'Remove from top 3' : 'Add to top 3'}
          pressed={Boolean(task.star)}
          onClick={() => updateTask(task.id, { star: !task.star })}
        />
        <IconButton icon="close" label={`Delete ${task.title}`} onClick={() => deleteTask(task)} />
      </div>

      <div className="task__meta">
        {task.time && <span className="u-tabular">{task.time}</span>}
        <PomoDots done={task.donePomos} total={task.pomos} />
        {isCarriedOver(task, today) && <span className="ui-badge">Carried over</span>}
        {task.status === 'todo' && (
          <button type="button" className="ui-btn ui-btn--sm u-push" onClick={start}>
            {task.donePomos > 0 ? 'Continue' : 'Start task'}
          </button>
        )}
      </div>

      {doing && (
        <div className="task__actions">
          <button type="button" className="ui-btn ui-btn--sm ui-btn--primary" onClick={(e) => finish(e.currentTarget)}>
            Mark done
          </button>
          <button type="button" className="ui-btn ui-btn--sm" onClick={start}>
            {linked ? (
              <>
                Timer <TimerClock />
              </>
            ) : (
              'Use timer'
            )}
          </button>
          <span className="u-push" />
          <IconButton icon="back" label={`Move ${task.title} back to To do`} onClick={() => moveTaskBack(task)} />
        </div>
      )}
    </li>
  );
}
