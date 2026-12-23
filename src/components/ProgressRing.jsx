const SIZE = 280;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

/** Circular ring that drains as the countdown runs. */
export default function ProgressRing({ fraction, children }) {
  const offset = C * (1 - Math.min(1, Math.max(0, fraction)));
  return (
    <div className="ring">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-2)" />
          </linearGradient>
        </defs>
        <circle className="ring-track" cx={SIZE / 2} cy={SIZE / 2} r={R} strokeWidth={STROKE} />
        <circle
          className="ring-bar"
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          strokeWidth={STROKE}
          strokeDasharray={C}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
        {/* tick marks like a clock face */}
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * 2 * Math.PI;
          const inner = R - STROKE - (i % 5 === 0 ? 10 : 5);
          const outer = R - STROKE - 2;
          return (
            <line
              key={i}
              className={i % 5 === 0 ? 'tick tick-major' : 'tick'}
              x1={SIZE / 2 + inner * Math.sin(a)}
              y1={SIZE / 2 - inner * Math.cos(a)}
              x2={SIZE / 2 + outer * Math.sin(a)}
              y2={SIZE / 2 - outer * Math.cos(a)}
            />
          );
        })}
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}
