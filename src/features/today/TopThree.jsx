import { useState } from 'react';
import { centerOf } from '../../lib/dom.js';
import { isCarriedOver, tasksForDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import { Check, PomoDots } from '../../ui/Controls.jsx';
import Dialog from '../../ui/Dialog.jsx';
import Icon from '../../ui/Icon.jsx';

const SLOTS = 3;
const ASK = ['What matters most today?', 'What comes next?', 'And one more?'];

function Priority({ task }) {
  const { today, link, completeTask, moveTaskBack, startItem, updateTask } = usePlanner();
  const done = task.status === 'done';
  const running = link?.kind === 'task' && link.id === task.id;
  const hint = [running || task.status === 'doing' ? 'In progress' : '', isCarriedOver(task, today) ? 'From before' : '', task.time].filter(Boolean).join(', ');
  return (
    <li className={`ui-tile slot ${done ? 'slot--done' : ''}`}>
      <Check checked={done} label={`Done: ${task.title}`} onChange={(on, el) => (on ? completeTask(task, centerOf(el)) : moveTaskBack(task))} />
      <div className="u-grow">
        <p className="slot__title" title={task.title}>
          {task.title}
        </p>
        <p className="slot__meta">
          {hint}
          {(task.pomos > 1 || task.donePomos > 0) && <PomoDots done={task.donePomos} total={task.pomos} />}
        </p>
      </div>
      {!done && (
        <button type="button" className="slot__btn" aria-label={`${running ? 'Open the timer for' : 'Start'} ${task.title}`} title="Start" onClick={() => startItem({ kind: 'task', id: task.id })}>
          <Icon name="play" />
        </button>
      )}
      <button type="button" className="slot__btn slot__star" aria-label={`Take ${task.title} out of the top 3`} title="Take out of the top 3" onClick={() => updateTask(task.id, { star: false })}>
        <Icon name="starred" />
      </button>
    </li>
  );
}

function EmptySlot({ ask, canPick, onPick }) {
  const { addTask } = usePlanner();
  const [title, setTitle] = useState('');
  const add = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({ title, star: true });
    setTitle('');
  };
  return (
    <li>
      <form className="slot slot--empty" onSubmit={add}>
        <input
          className="slot__input"
          value={title}
          maxLength={120}
          autoComplete="off"
          enterKeyHint="done"
          aria-label="New top 3 task"
          placeholder={ask}
          onChange={(e) => setTitle(e.target.value)}
        />
        {title.trim() ? (
          <button type="submit" className="slot__btn" aria-label="Add to the top 3">
            <Icon name="plus" />
          </button>
        ) : (
          canPick && (
            <button type="button" className="slot__btn" aria-label="Pick a task from today" title="Pick a task from today" onClick={onPick}>
              <Icon name="star" />
            </button>
          )
        )}
      </form>
    </li>
  );
}

function PickDialog({ tasks, onClose }) {
  const { updateTask } = usePlanner();
  return (
    <Dialog
      title="Pick from today"
      text="It moves into your top 3 and stays on the board."
      width={420}
      onClose={onClose}
      actions={
        <button type="button" className="ui-btn" onClick={onClose}>
          Cancel
        </button>
      }
    >
      <ul className="u-col u-gap-2 u-mt-4">
        {tasks.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              className="ui-tile ui-tile--press slot slot--option"
              onClick={() => {
                updateTask(t.id, { star: true });
                onClose();
              }}
            >
              <Icon name="star" />
              <span className="u-grow slot__title">{t.title}</span>
              <span className="u-text-sm u-soft">{t.time}</span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

export default function TopThree() {
  const { today, tasks } = usePlanner();
  const [picking, setPicking] = useState(false);
  const list = tasksForDay(tasks, today, today);
  const starred = list.filter((t) => t.star);
  // with more than three stars, open ones come first
  const top = starred.length > SLOTS ? [...starred].sort((a, b) => (a.status === 'done') - (b.status === 'done')).slice(0, SLOTS) : starred;
  const others = list.filter((t) => !t.star && t.status !== 'done');
  const done = top.filter((t) => t.status === 'done').length;

  return (
    <section className="ui-card today__top" aria-labelledby="top-title">
      <div className="ui-card__head">
        <h2 id="top-title" className="ui-card__title">
          Top 3
        </h2>
        {top.length > 0 && (
          <span className="ui-card__meta">
            {done} of {top.length} done
          </span>
        )}
      </div>
      <ol className="u-col u-gap-2">
        {top.map((t) => (
          <Priority key={t.id} task={t} />
        ))}
        {Array.from({ length: SLOTS - top.length }, (_, i) => (
          <EmptySlot key={`empty-${top.length + i}`} ask={ASK[top.length + i]} canPick={others.length > 0} onPick={() => setPicking(true)} />
        ))}
      </ol>
      {starred.length > SLOTS && <p className="u-text-sm u-soft u-mt-3">{starred.length - SLOTS} more starred on the board</p>}
      {picking && <PickDialog tasks={others} onClose={() => setPicking(false)} />}
    </section>
  );
}
