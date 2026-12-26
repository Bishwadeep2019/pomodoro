import { PRESETS } from '../../lib/plan.js';
import { Switch } from '../../ui/Controls.jsx';

function TimeInput({ label, hint, minName, secName, draft, onChange }) {
  const onSec = (v) => {
    const digits = v.replace(/\D/g, '').slice(-2);
    onChange(secName, digits);
  };
  return (
    <div className="ui-field">
      <span className="ui-label">
        {label} <span className="ui-hint">{hint}</span>
      </span>
      <div className="time-input" role="group" aria-label={label}>
        <input
          className="ui-input number"
          type="number"
          inputMode="numeric"
          min="0"
          aria-label={`${label} minutes`}
          value={draft[minName]}
          onChange={(e) => onChange(minName, e.target.value)}
        />
        <span className="time-sep">:</span>
        <input
          className="ui-input number"
          type="text"
          inputMode="numeric"
          maxLength={2}
          aria-label={`${label} seconds`}
          value={draft[secName]}
          onChange={(e) => onSec(e.target.value)}
          onBlur={(e) => {
            const n = Math.min(59, Number(e.target.value) || 0);
            onChange(secName, String(n).padStart(2, '0'));
          }}
        />
        <span className="time-units">
          <span>min</span>
          <span>sec</span>
        </span>
      </div>
    </div>
  );
}

/** Plain settings form: type work and break time (MM:SS), rounds, ladder step, auto-start. */
export default function SettingsPanel({ draft, dirty, onChange, onSave, onPreset }) {
  return (
    <section className="ui-card">
      <header className="ui-card__head">
        <h2 className="ui-card__title">Session settings</h2>
        {dirty && <span className="ui-card__meta u-accent u-semibold">unsaved changes</span>}
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <div className="u-grid-2 u-gap-4 settings-grid">
          <TimeInput label="Work time" hint="up to 180 min" minName="workMin" secName="workSec" draft={draft} onChange={onChange} />
          <TimeInput label="Break time" hint="up to 120 min" minName="breakMin" secName="breakSec" draft={draft} onChange={onChange} />

          <label className="ui-field">
            <span className="ui-label">
              Rounds <span className="ui-hint">1–12</span>
            </span>
            <input
              className="ui-input number"
              type="number"
              min="1"
              max="12"
              value={draft.rounds}
              onChange={(e) => onChange('rounds', e.target.value)}
            />
          </label>

          <label className="ui-field">
            <span className="ui-label">
              Ladder step <span className="ui-hint">min less work each round</span>
            </span>
            <input
              className="ui-input number"
              type="number"
              min="0"
              max="30"
              value={draft.ladderStep}
              onChange={(e) => onChange('ladderStep', e.target.value)}
            />
          </label>
        </div>

        <div className="u-flex u-between u-gap-3 u-mt-5">
          <span className="ui-label">Start the next phase automatically</span>
          <Switch label="Start the next phase automatically" checked={draft.autoStart} onChange={(on) => onChange('autoStart', on)} />
        </div>

        <div className="u-flex u-wrap u-between u-gap-3 u-mt-5">
          <div className="u-flex u-wrap u-gap-2" role="group" aria-label="Presets">
            {Object.entries(PRESETS).map(([key, p]) => (
              <button key={key} type="button" className="ui-chip" onClick={() => onPreset(key)}>
                {p.label}
              </button>
            ))}
          </div>
          <button type="submit" className="ui-btn ui-btn--primary ui-btn--sm" disabled={!dirty}>
            Save &amp; restart <kbd>Ctrl S</kbd>
          </button>
        </div>
      </form>
    </section>
  );
}
