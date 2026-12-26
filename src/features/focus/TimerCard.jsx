import { formatClock } from '../../state/useCountdown.js';
import FlowMeter from './FlowMeter.jsx';
import MinuteLadder from './MinuteLadder.jsx';
import ProgressRing from './ProgressRing.jsx';

const PRIMARY = { idle: 'Start', running: 'Pause', paused: 'Resume', done: 'Next…' };

function stateLabel({ planComplete, status, isBreak }) {
  if (planComplete) return 'all rounds done';
  if (status === 'idle') return 'ready';
  if (status === 'done') return `${isBreak ? 'break' : 'work'} complete`;
  return status;
}

/** Clock, controls, flow meter and minute ladder. */
export default function TimerCard({ focus }) {
  const { isBreak, status, durationMs, remainingMs, round, plan, streakMs, workRunning, startPause, reset, skip } = focus;
  const clock = formatClock(remainingMs);

  return (
    <section className="ui-card timer">
      <header className="ui-card__head">
        <h2 className="ui-card__title">{isBreak ? 'Break' : 'Work'}</h2>
        <span className="u-soft u-text-sm">{isBreak ? 'step away from the screen' : 'one thing at a time'}</span>
        <span className="ui-card__meta">
          Round {round + 1} of {plan.rounds}
        </span>
      </header>

      <div className="timer__clock">
        {isBreak && <span className="timer__breath" aria-hidden="true" />}
        <ProgressRing fraction={durationMs ? remainingMs / durationMs : 0}>
          <div className="timer__digits" role="timer" aria-live="off" aria-label={`${clock} remaining`}>
            {clock}
          </div>
          <span className={`ui-badge timer__state timer__state--${status}`}>{stateLabel(focus)}</span>
          {isBreak && status === 'running' && (
            <div className="timer__breathe" aria-hidden="true">
              <span>breathe in</span>
              <span>breathe out</span>
            </div>
          )}
        </ProgressRing>
      </div>

      <div className="timer__controls">
        <button type="button" className="ui-btn ui-btn--primary timer__start" onClick={startPause} disabled={status === 'done'}>
          {PRIMARY[status]} <kbd>Space</kbd>
        </button>
        <button type="button" className="ui-btn" onClick={reset} disabled={status === 'idle'}>
          Reset <kbd>R</kbd>
        </button>
        <button type="button" className="ui-btn" onClick={skip}>
          Skip <kbd>S</kbd>
        </button>
      </div>

      {!isBreak && <FlowMeter streakMs={streakMs} workMs={durationMs} running={workRunning} paused={status === 'paused'} />}
      <MinuteLadder durationMs={durationMs} remainingMs={remainingMs} status={status} />
    </section>
  );
}
