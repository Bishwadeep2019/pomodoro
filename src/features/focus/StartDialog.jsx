import { useState } from 'react';
import { LIMITS, PRESETS, focusFor, shortDuration } from '../../lib/plan.js';
import { Stepper } from '../../ui/Controls.jsx';
import Dialog from '../../ui/Dialog.jsx';
import './overlays.scss';

const SHORT = { focusSec: 600, breakSec: 120, ladderStep: 0, autoStart: true };

/** The saved timer settings first, then presets that differ from them. */
function rhythms(myPlan) {
  const others = [
    { id: 'classic', label: 'Classic', plan: PRESETS.classic.plan },
    { id: 'deep', label: 'Deep', plan: PRESETS.deep.plan },
    { id: 'short', label: 'Short', plan: SHORT },
  ].filter((r) => r.plan.focusSec !== myPlan.focusSec || r.plan.breakSec !== myPlan.breakSec || myPlan.ladderStep > 0);
  return [{ id: 'mine', label: 'My timer', plan: myPlan }, ...others];
}

function totalLabel(plan) {
  let sec = 0;
  for (let i = 0; i < plan.rounds; i += 1) sec += focusFor(plan, i) + plan.breakSec;
  const min = Math.max(1, Math.round(sec / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
}

/** How to start a task or habit: with a Pomodoro session, or (tasks only) without a timer. */
export default function StartDialog({ item, myPlan, replaces, onPomodoro, onJustStart, onCancel }) {
  const [minRounds, maxRounds] = LIMITS.rounds;
  const options = rhythms(myPlan);
  // a habit measured in minutes needs a different number of rounds for each rhythm
  const needed = (plan) => Math.min(maxRounds, item.rounds ?? Math.max(1, Math.ceil((item.minutes * 60) / plan.focusSec)));
  const [choice, setChoice] = useState('mine');
  const [picked, setPicked] = useState(null); // rounds chosen by hand
  const base = options.find((o) => o.id === choice).plan;
  const plan = { ...base, rounds: picked ?? needed(base) };

  return (
    <Dialog
      title={item.title}
      text="How do you want to work on it?"
      width={500}
      onClose={onCancel}
      actions={
        <>
          <button type="button" className="ui-btn ui-btn--quiet" onClick={onCancel}>
            Cancel
          </button>
          {item.plain && (
            <button type="button" className="ui-btn" onClick={onJustStart}>
              Just start
            </button>
          )}
          <button type="button" className="ui-btn ui-btn--primary" data-autofocus onClick={() => onPomodoro(plan)}>
            Start Pomodoro
          </button>
        </>
      }
    >
      <div className="u-grid-2 u-gap-2 u-mt-5" role="group" aria-label="Pomodoro rhythm">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className="ui-chip rhythm"
            aria-pressed={choice === o.id}
            onClick={() => setChoice(o.id)}
          >
            <span>{o.label}</span>
            <span className="u-push u-bold">
              {shortDuration(o.plan.focusSec)} / {shortDuration(o.plan.breakSec)}
            </span>
          </button>
        ))}
      </div>
      <div className="u-flex u-wrap u-gap-3 u-mt-5">
        <span className="ui-label">Rounds</span>
        <Stepper label="rounds" value={plan.rounds} min={minRounds} max={maxRounds} onChange={setPicked} />
        <span className="ui-hint">{totalLabel(plan)} with breaks</span>
      </div>
      {replaces && <p className="u-text-sm u-accent u-mt-3">This replaces the timer session that is going now.</p>}
    </Dialog>
  );
}
