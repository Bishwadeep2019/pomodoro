import { MOODS } from '../../lib/days.js';
import { formatDay } from '../../lib/tasks.js';
import { usePlanner } from '../../state/Provider.jsx';
import Empty from './Empty.jsx';
import { useCells, useSize } from './useCells.jsx';
import { longDay, moodLabel } from './week.js';

const GUTTER = 48; // room for the scale on the left
const TOP = 26; // room for a panel's name
const GAP = 54; // between the two panels
const FOOT = 34; // room for the days
const MIN_H = 290;
const MAX_H = 420;

/** Splits the week into runs of neighbouring days that have a value, so a gap stays a gap. */
function runsOf(list, key) {
  const runs = [[]];
  list.forEach((d, i) => {
    if (d[key] === null) runs.push([]);
    else runs.at(-1).push(i);
  });
  return runs.filter((run) => run.length);
}

/** Mood and energy above each other on the same days, each on its own scale. */
export default function MoodChart({ list, current }) {
  const { today } = usePlanner();
  const [ref, { width, height }] = useSize();
  const { groupProps, cellProps, tip } = useCells(
    (day) => {
      const d = list.find((x) => x.day === day);
      return {
        title: longDay(day),
        rows: [
          ['Mood', moodLabel(d.mood) || 'Not noted'],
          ['Energy', d.energy === null ? 'Not noted' : `${d.energy} of 100`],
        ],
        text: d.note,
      };
    },
    current ? today : list[0].day
  );

  const empty = list.every((d) => d.mood === null && d.energy === null);
  // the chart fills its card; mood gets the larger share
  const total = Math.min(MAX_H, Math.max(MIN_H, height));
  const plots = total - TOP - GAP - FOOT;
  const moodH = Math.round(plots * 0.62);
  const energyH = plots - moodH;
  const energyTop = TOP + moodH + GAP;
  const step = (width - GUTTER) / 7;
  const x = (i) => GUTTER + step * (i + 0.5);
  const moodY = (v) => TOP + 8 + ((5 - v) / 4) * (moodH - 16);
  const energyY = (v) => energyTop + (1 - v / 100) * energyH;
  const path = (run, key, y) => run.map((i, n) => `${n ? 'L' : 'M'}${x(i)} ${y(list[i][key])}`).join('');
  const energyRuns = runsOf(list, 'energy');

  return (
    <section className="ui-card insights__mood" aria-labelledby="ins-mood">
      <div className="ui-card__head">
        <h2 id="ins-mood" className="ui-card__title">
          Mood and energy
        </h2>
      </div>
      <div ref={ref} className="chart insights__fill" style={empty ? undefined : { minHeight: MIN_H }}>
        {empty && (
          <Empty icon="sun" text={current ? 'Nothing noted yet this week. Pick a face on Today and the line starts here.' : 'No mood or energy was noted this week.'} />
        )}
        {!empty && width > 0 && (
          <svg width={width} height={total} role="group" aria-label="Mood and energy by day. Use the arrow keys to move." {...groupProps}>
            <g aria-hidden="true">
              <text className="chart__name" x="0" y="12">
                Mood
              </text>
              {MOODS.map(({ value, label }) => (
                <g key={value}>
                  <path className="chart__grid" d={`M${GUTTER} ${moodY(value)}H${width}`} />
                  <text className="chart__tick" x="0" y={moodY(value) + 4}>
                    {label}
                  </text>
                </g>
              ))}
              <text className="chart__name" x="0" y={energyTop - 19}>
                Energy
              </text>
              {[0, 50, 100].map((v) => (
                <g key={v}>
                  <path className="chart__grid" d={`M${GUTTER} ${energyY(v)}H${width}`} />
                  <text className="chart__tick" x="0" y={energyY(v) + 4}>
                    {v}
                  </text>
                </g>
              ))}
            </g>
            {list.map((d, i) => (
              <g key={d.day} className="chart__cell" {...cellProps(d.day)}>
                <rect className="chart__hit" x={x(i) - step / 2} y={TOP - 8} width={step} height={total - TOP + 8} rx="12" />
                <text className={`chart__day ${d.day === today ? 'is-today' : ''}`} x={x(i)} y={total - 10}>
                  {formatDay(d.day, { weekday: 'short' })}
                </text>
              </g>
            ))}
            <g className="chart__marks" aria-hidden="true">
              {runsOf(list, 'mood').map((run) => (
                <path key={run[0]} className="chart__line" d={path(run, 'mood', moodY)} />
              ))}
              {energyRuns.map((run) => (
                <g key={run[0]} className="chart__energy">
                  <path className="chart__area" d={`${path(run, 'energy', energyY)}V${energyY(0)}H${x(run[0])}Z`} />
                  <path className="chart__line" d={path(run, 'energy', energyY)} />
                </g>
              ))}
              {list.map((d, i) => (
                <g key={d.day}>
                  {d.mood !== null && <circle className={`chart__dot mood-${d.mood}`} cx={x(i)} cy={moodY(d.mood)} r="6.5" />}
                  {d.energy !== null && <circle className="chart__dot chart__dot--energy" cx={x(i)} cy={energyY(d.energy)} r="4" />}
                </g>
              ))}
            </g>
          </svg>
        )}
      </div>
      {tip}
    </section>
  );
}
