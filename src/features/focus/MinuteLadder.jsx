const MAX_BLOCKS = 60;

/**
 * One block per minute of the current phase, counting down N → 1.
 * Finished minutes fade, the current minute fills up, upcoming ones wait.
 */
export default function MinuteLadder({ durationMs, remainingMs, status }) {
  const totalMinutes = Math.ceil(durationMs / 60000);
  const currentMinute = status === 'done' ? 0 : Math.ceil(remainingMs / 60000);
  const shown = Math.min(totalMinutes, MAX_BLOCKS);
  const intoMinute = remainingMs > 0 ? 1 - ((remainingMs % 60000) || 60000) / 60000 : 1;

  const blocks = [];
  for (let m = shown; m >= 1; m -= 1) {
    let state = 'upcoming';
    if (m > currentMinute) state = 'done';
    else if (m === currentMinute) state = 'current';
    blocks.push(
      <li key={m} className={`ml-block ${state}`} aria-label={`minute ${m}, ${state}`}>
        {state === 'current' && <span className="ml-fill" style={{ transform: `scaleX(${intoMinute})` }} />}
        <span className="ml-num">{m}</span>
      </li>
    );
  }

  return (
    <div className="minute-ladder" aria-label="Minute ladder">
      <div className="ml-head">
        <span className="ml-title">Minutes left</span>
        <span className="ml-sub">
          {currentMinute > 0 ? `${currentMinute} of ${totalMinutes} min` : 'clear'}
          {totalMinutes > MAX_BLOCKS && ` · last ${MAX_BLOCKS} shown`}
        </span>
      </div>
      <ol className="ml-blocks">{blocks}</ol>
    </div>
  );
}
