import { usePlanner } from '../../state/Provider.jsx';
import Icon from '../../ui/Icon.jsx';
import TaskCard from './TaskCard.jsx';
import { useCardDrag } from './useCardDrag.js';

const COLUMNS = [
  { id: 'todo', title: 'To do', empty: 'Nothing waiting. Add a task above.' },
  { id: 'doing', title: 'In progress', empty: 'Drag a task here to start it.' },
  { id: 'done', title: 'Done', empty: 'Finished tasks land here.' },
];

/** Three columns of cards. Dropping a card does the same as pressing the matching button. */
export default function KanbanBoard({ tasks }) {
  const { startItem, completeTask, moveTaskBack } = usePlanner();
  const { drag, onPointerDown } = useCardDrag((task, column, point) => {
    if (task.status === column) return;
    if (column === 'todo') moveTaskBack(task);
    else if (column === 'doing') startItem({ kind: 'task', id: task.id });
    else completeTask(task, point);
  });
  const dragged = tasks.find((t) => t.id === drag.id);

  return (
    <div className="board">
      {COLUMNS.map((col) => {
        const cards = tasks.filter((t) => t.status === col.id);
        const target = dragged && drag.over === col.id && dragged.status !== col.id;
        return (
          <section
            key={col.id}
            data-column={col.id}
            className={`column column--${col.id} ${target ? 'column--target' : ''}`}
            aria-label={col.title}
          >
            <header className="column__head">
              <Icon name={col.id} />
              <h2 className="u-text-lg">{col.title}</h2>
              <span className="ui-badge">{cards.length}</span>
            </header>
            {cards.length ? (
              <ul className="u-col u-gap-2">
                {cards.map((t) => (
                  <TaskCard key={t.id} task={t} dragging={drag.id === t.id} onPointerDown={onPointerDown} />
                ))}
              </ul>
            ) : (
              <p className="ui-empty column__empty">{col.empty}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
