import { PRESETS } from '../lib/plan.js';

function TimeInput({ label, hint, minName, secName, draft, onChange }) {
  const onSec = (v) => {
    const digits = v.replace(/\D/g, '').slice(-2);
    onChange(secName, digits);
  };
  return (
    <div className="field">
      <span className="field-label">
        {label} <span className="field-hint">{hint}</span>
      </span>
      <div className="time-input" role="group" aria-label={label}>
        <input
          type="number"
          inputMode="numeric"
          min="0"
          aria-label={`${label} minutes`}
          value={draft[minName]}
          onChange={(e) => onChange(minName, e.target.value)}
        />
        <span className="time-sep">:</span>
        <input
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
    <section className="pane settings">
      <header className="pane-head">
        <h2>Session settings</h2>
        {dirty && <span className="unsaved">● unsaved changes</span>}
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <div className="field-grid">
          <TimeInput label="Work time" hint="up to 180 min" minName="workMin" secName="workSec" draft={draft} onChange={onChange} />
          <TimeInput label="Break time" hint="up to 120 min" minName="breakMin" secName="breakSec" draft={draft} onChange={onChange} />

          <label className="field">
            <span className="field-label">
              Rounds <span className="field-hint">1–12</span>
            </span>
            <input
              className="num-input"
              type="number"
              min="1"
              max="12"
              value={draft.rounds}
              onChange={(e) => onChange('rounds', e.target.value)}
            />
          </label>

          <label className="field">
            <span className="field-label">
              Ladder step <span className="field-hint">min less work each round</span>
            </span>
            <input
              className="num-input"
              type="number"
              min="0"
              max="30"
              value={draft.ladderStep}
              onChange={(e) => onChange('ladderStep', e.target.value)}
            />
          </label>
        </div>

        <div className="switch-row">
          <span className="field-label">Start the next phase automatically</span>
          <button
            type="button"
            className={`switch ${draft.autoStart ? 'on' : ''}`}
            role="switch"
            aria-checked={draft.autoStart}
            aria-label="Auto-start next phase"
            onClick={() => onChange('autoStart', !draft.autoStart)}
          >
            <span className="switch-knob" />
          </button>
        </div>

        <div className="settings-actions">
          <div className="presets" role="group" aria-label="Presets">
            {Object.entries(PRESETS).map(([key, p]) => (
              <button key={key} type="button" className="chip" onClick={() => onPreset(key)}>
                {p.label}
              </button>
            ))}
          </div>
          <button type="submit" className="btn btn-save" disabled={!dirty}>
            Save &amp; restart <kbd>Ctrl S</kbd>
          </button>
        </div>
      </form>
    </section>
  );
}
