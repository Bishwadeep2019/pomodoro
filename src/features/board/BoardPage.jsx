import { useState } from 'react';
import { tasksForDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import AddTask from './AddTask.jsx';
import KanbanBoard from './KanbanBoard.jsx';
import DayHeader from './DayHeader.jsx';
import './board.scss';

/** One day's tasks as a kanban board. */
export default function BoardPage() {
  const { tasks, today, addTask } = usePlanner();
  const [picked, setPicked] = useState(null); // null = follow today
  const day = picked ?? today;
  const list = tasksForDay(tasks, day, today);

  return (
    <main className="page">
      <DayHeader day={day} done={list.filter((t) => t.status === 'done').length} total={list.length} onDay={(d) => setPicked(d === today ? null : d)}>
        <AddTask onAdd={(fields) => addTask({ ...fields, day })} />
      </DayHeader>
      <KanbanBoard tasks={list} />
    </main>
  );
}
