import { formatClock } from '../../state/useCountdown.js';

const STAGES = [
  { name: 'Warming up', tip: 'Pick one task and close the other tabs.' },
  { name: 'Getting focused', tip: 'Phone face down. Let each thought finish.' },
  { name: 'In flow', tip: "You're in flow. Stay with it, nothing else matters right now." },
];

/** Thresholds (ms) for a work session: 5 / 15 min, scaled down for short sessions. */
export function flowThresholds(workMs) {
  return [Math.min(5 * 60000, workMs * 0.2), Math.min(15 * 60000, workMs * 0.6)];
}

export function flowStage(streakMs, workMs) {
  const [t1, t2] = flowThresholds(workMs);
  if (streakMs >= t2) return 2;
  if (streakMs >= t1) return 1;
  return 0;
}

/** Shows how deep into flow the current uninterrupted work streak is. */
export default function FlowMeter({ streakMs, workMs, running, paused }) {
  const [t1, t2] = flowThresholds(workMs);
  const stage = flowStage(streakMs, workMs);
  const fill = Math.min(1, streakMs / t2);

  let tip = STAGES[stage].tip;
  let label = STAGES[stage].name;
  if (!running) {
    label = paused ? 'Paused, streak reset' : 'Not started';
    tip = paused
      ? 'Flow builds from uninterrupted time. Resume and stay with one task.'
      : 'Start working to build flow. Pausing resets the streak.';
  }

  return (
    <div className={`ui-tile flow-meter stage-${stage} ${running ? 'running' : ''}`} aria-label="Flow meter">
      <div className="fm-head">
        <span className="fm-title">Flow</span>
        <span className="fm-stage">{label}</span>
        <span className="fm-time">{formatClock(streakMs)} uninterrupted</span>
      </div>
      <div className="fm-track">
        <span className="fm-fill" style={{ width: `${fill * 100}%` }} />
        <i className="fm-mark" style={{ left: `${(t1 / t2) * 100}%` }} />
      </div>
      <div className="fm-steps">
        {STAGES.map((s, i) => (
          <span key={s.name} className={running && i <= stage ? 'on' : ''}>
            {s.name}
          </span>
        ))}
      </div>
      <p className="fm-tip">{tip}</p>
    </div>
  );
}
