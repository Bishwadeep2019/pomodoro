import { focusFor, shortDuration } from '../../lib/plan.js';

/** The plan as a ladder of rounds: each row = work bar + break bar, sized by time. */
export default function SessionLadder({ plan, round, phase, planComplete, progress }) {
  const rows = Array.from({ length: plan.rounds }, (_, i) => ({ i, work: focusFor(plan, i) }));
  const maxTotal = Math.max(...rows.map((r) => r.work + plan.breakSec));
  const totalSec = rows.reduce((sum, r) => sum + r.work + plan.breakSec, 0);

  const segState = (i, seg) => {
    if (planComplete || i < round) return 'done';
    if (i > round) return 'pending';
    if (seg === 'work') return phase === 'focus' ? 'current' : 'done';
    return phase === 'break' ? 'current' : 'pending';
  };

  return (
    <section className="ui-card session-ladder">
      <header className="ui-card__head">
        <h2 className="ui-card__title">Session plan</h2>
        <span className="ui-card__meta">
          {plan.rounds} {plan.rounds === 1 ? 'round' : 'rounds'} · {shortDuration(totalSec)} total
        </span>
      </header>
      <ol className="sl-rows">
        {rows.map(({ i, work }) => {
          const wState = segState(i, 'work');
          const bState = segState(i, 'break');
          const rowState = planComplete || i < round ? 'done' : i === round ? 'current' : 'pending';
          return (
            <li key={i} className={`sl-row ${rowState}`}>
              <span className="sl-label">Round {i + 1}</span>
              <div className="sl-track" style={{ width: `${((work + plan.breakSec) / maxTotal) * 100}%` }}>
                <span className={`sl-seg sl-work ${wState}`} style={{ flexGrow: work }}>
                  {wState === 'current' && <span className="sl-fill" style={{ width: `${progress * 100}%` }} />}
                  <span className="sl-text">{shortDuration(work)}</span>
                </span>
                <span className={`sl-seg sl-break ${bState}`} style={{ flexGrow: plan.breakSec }}>
                  {bState === 'current' && <span className="sl-fill" style={{ width: `${progress * 100}%` }} />}
                  <span className="sl-text">{shortDuration(plan.breakSec)}</span>
                </span>
              </div>
              <span className="sl-status">{rowState === 'done' ? '✓' : rowState === 'current' ? '●' : ''}</span>
            </li>
          );
        })}
      </ol>
      <footer className="sl-legend">
        <span><i className="sw sw-work" /> work</span>
        <span><i className="sw sw-break" /> break</span>
      </footer>
    </section>
  );
}
