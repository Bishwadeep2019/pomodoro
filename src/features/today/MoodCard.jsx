import { MOODS, dayOf } from '../../lib/days.js';
import { usePlanner } from '../../state/Provider.jsx';

// Drawn on a 48-pixel face. One entry per mood, from Rough to Great.
const FACES = {
  1: { tint: 'lilac', eyes: 'M13 19.5l6-2.5M35 19.5l-6-2.5M17 23v1.5M31 23v1.5', mouth: 'M16.5 35c2-5 13-5 15 0' },
  2: { tint: 'sky', eyes: 'M17 20.5v2M31 20.5v2', mouth: 'M18 33c2.5-2.6 9.5-2.6 12 0' },
  3: { tint: 'mint', eyes: 'M17 20v2.5M31 20v2.5', mouth: 'M18 31.5h12' },
  4: { tint: 'butter', eyes: 'M17 19.5V22M31 19.5V22', mouth: 'M16.5 29c3 5 12 5 15 0' },
  5: { tint: 'peach', eyes: 'M14 21.5c1.5-3 4.5-3 6 0M28 21.5c1.5-3 4.5-3 6 0', mouth: 'M15.5 27.5h17c0 10.5-17 10.5-17 0Z', open: true },
};
const ENERGY = ['Empty', 'Low', 'Steady', 'Lively', 'Full'];
const energyWord = (value) => ENERGY[Math.min(4, Math.floor(value / 20))];

function Face({ value }) {
  const { eyes, mouth, open } = FACES[value];
  return (
    <svg className="face" viewBox="0 0 48 48" aria-hidden="true">
      <circle className="face__skin" cx="24" cy="24" r="22" />
      <path className="face__line" d={eyes} />
      <path className={`face__line ${open ? 'face__line--open' : ''}`} d={mouth} />
    </svg>
  );
}

export default function MoodCard() {
  const { today, days, updateDay } = usePlanner();
  const { mood, energy, note } = dayOf(days, today);
  const level = energy ?? 50;

  return (
    <section className="ui-card today__mood" aria-labelledby="mood-title">
      <div className="ui-card__head">
        <h2 id="mood-title" className="ui-card__title">
          How do you feel?
        </h2>
      </div>
      <div className="mood">
        <div className="mood__faces" role="group" aria-labelledby="mood-title">
          {MOODS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={`mood__pick u-tint-${FACES[value].tint}`}
              aria-pressed={mood === value}
              onClick={() => updateDay({ mood: mood === value ? null : value })}
            >
              <Face value={value} />
              {label}
            </button>
          ))}
        </div>
        <div className="mood__rest">
          <label className="mood__energy">
            <span className="u-flex u-between">
              <span className="ui-label">Energy</span>
              <span className="u-text-sm u-soft">{energy === null ? 'Slide to set' : energyWord(energy)}</span>
            </span>
            <input
              className="ui-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              value={level}
              style={{ '--fill': energy === null ? '0%' : `${level}%` }}
              aria-valuetext={energy === null ? 'Not set' : energyWord(level)}
              onChange={(e) => updateDay({ energy: Number(e.target.value) })}
            />
          </label>
          <input
            className="ui-input"
            value={note}
            maxLength={140}
            autoComplete="off"
            aria-label="A line about today"
            placeholder="A line about today"
            onChange={(e) => updateDay({ note: e.target.value })}
          />
        </div>
      </div>
    </section>
  );
}
