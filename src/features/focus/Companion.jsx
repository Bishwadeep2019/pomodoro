import Flower from '../scene/Flower.jsx';
import { flowStage } from './FlowMeter.jsx';

const LINES = {
  idle: 'Ready when you are. One thing at a time.',
  focus: ['Settling in. Let the first few minutes be slow.', 'You are finding your rhythm. Keep going.', 'You are in flow. Nothing else needs you right now.'],
  break: 'Rest your eyes. Breathe in, breathe out.',
  breakIdle: 'Your break is ready when you are.',
  paused: 'Paused. Your place is kept.',
  workDone: 'Session complete. Wrapping up.',
  breakDone: 'Break over. Back to it, gently.',
  coffee: 'Well done. You earned a coffee.',
  planDone: 'Every round is done. Go and stretch.',
};

/** What to say, and whether the flower is open: [line, open]. */
function stateOf({ planComplete, status, isBreak, toast, streakMs, durationMs }) {
  if (planComplete) return [LINES.planDone, true];
  if (status === 'done') return [isBreak ? LINES.breakDone : LINES.workDone, true];
  if (toast) return [LINES.coffee, true];
  if (status === 'running') return isBreak ? [LINES.break, true] : [LINES.focus[flowStage(streakMs, durationMs)], false];
  if (status === 'paused') return [LINES.paused, isBreak];
  return isBreak ? [LINES.breakIdle, true] : [LINES.idle, false];
}

/** One quiet line and a flower that opens when the work is done. */
export default function Companion({ focus }) {
  const [line, open] = stateOf(focus);
  return (
    <section className="ui-card companion">
      <Flower className="companion__flower" kind={0} open={open} />
      <p className="u-serif u-text-xl" key={line}>
        {line}
      </p>
    </section>
  );
}
