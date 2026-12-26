import { formatDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import { useCells, useSize } from './useCells.jsx';

const TOP = 24;
const PLOT = 116;
const HEIGHT = TOP + PLOT + 30;
const BAR = 24;
const R = 6;

/**
 * Seven columns. `goal` draws a line to reach; columns that reach it get a tick.
 * `isKnown(day)` tells a real zero from a day nobody wrote anything about.
 */
export default function DayBars({ list, field, goal, goalLabel, label, describe, tone, current, isKnown = () => true }) {
  const { today } = usePlanner();
  const [ref, { width }] = useSize();
  const { groupProps, cellProps, tip } = useCells((day) => describe(list.find((d) => d.day === day)), current ? today : list[0].day);

  const max = Math.max(1, goal ? goal * 1.15 : 0, ...list.map((d) => d[field]));
  const step = width / 7;
  const y = (v) => TOP + PLOT * (1 - v / max);
  const base = TOP + PLOT;
  // a number that would sit on the goal line goes inside its column
  const inside = (v) => goal && v < goal && y(v) - y(goal) < 20 && base - y(v) > 24;
  const column = (i, v) => {
    const left = step * (i + 0.5) - BAR / 2;
    const h = Math.max(3, base - y(v));
    const r = Math.min(R, h);
    return `M${left} ${base}v${r - h}q0 ${-r} ${r} ${-r}h${BAR - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`;
  };

  return (
    <div ref={ref} className={`chart chart--${tone}`} style={{ minHeight: HEIGHT }}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="group" aria-label={`${label}. Use the arrow keys to move.`} {...groupProps}>
          {list.map((d, i) => (
            <g key={d.day} className="chart__cell" {...cellProps(d.day)}>
              <rect className="chart__hit" x={step * i} y="0" width={step} height={HEIGHT} rx="12" />
              {d[field] > 0 && <path className="chart__bar" d={column(i, d[field])} />}
              <text className={`chart__day ${d.day === today ? 'is-today' : ''}`} x={step * (i + 0.5)} y={HEIGHT - 8}>
                {formatDay(d.day, { weekday: 'short' })}
              </text>
            </g>
          ))}
          <g className="chart__marks" aria-hidden="true">
            <path className="chart__grid" d={`M0 ${base + 0.5}H${width}`} />
            {goal && <path className="chart__goal" d={`M0 ${y(goal)}H${width}`} />}
            {list.map((d, i) => (
              <g key={d.day}>
                {goal && d[field] >= goal && <path className="chart__reached" transform={`translate(${step * (i + 0.5) - 6} ${base - 20})`} d="M1.5 6.5l3 3 6-6.5" />}
                {!d.future && (
                  <text className={`chart__value ${d[field] ? '' : 'is-zero'} ${inside(d[field]) ? 'is-inside' : ''}`} x={step * (i + 0.5)} y={y(d[field]) + (inside(d[field]) ? 17 : -7)}>
                    {isKnown(d) ? d[field] : '–'}
                  </text>
                )}
              </g>
            ))}
          </g>
        </svg>
      )}
      {goalLabel && <p className="chart__key">{goalLabel}</p>}
      {tip}
    </div>
  );
}
