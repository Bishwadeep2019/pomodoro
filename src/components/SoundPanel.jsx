import { SOUND_OPTIONS } from '../lib/ambience.js';
import { DEFAULT_YOUTUBE, youtubeId } from '../lib/sounds.js';

function SoundRow({ label, value, onChange, onPreview, previewing }) {
  const canPreview = value !== 'off' && value !== 'youtube';
  return (
    <div className="sound-row">
      <span className="field-label">{label}</span>
      <div className="sound-chips" role="radiogroup" aria-label={`${label} sound`}>
        {SOUND_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            className={`chip sound-chip ${value === o.id ? 'active' : ''}`}
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
        <button
          type="button"
          className={`chip preview-btn ${previewing ? 'active' : ''}`}
          disabled={!canPreview}
          onClick={onPreview}
          title={canPreview ? 'Listen for 6 seconds' : 'Nothing to preview'}
        >
          {previewing ? '■ Stop' : '▶ Preview'}
        </button>
      </div>
    </div>
  );
}

/** Pick background sounds for work and break, volume, chime and a YouTube link. */
export default function SoundPanel({ sounds, onChange, preview, onPreview }) {
  const set = (k, v) => onChange({ ...sounds, [k]: v });
  const usesYoutube = sounds.work === 'youtube' || sounds.break === 'youtube';
  const ytValid = Boolean(youtubeId(sounds.youtube));

  return (
    <section className="pane sounds">
      <header className="pane-head">
        <h2>Sounds</h2>
        <span className="pane-meta">plays while the timer runs</span>
      </header>

      <div className="sound-body">
        <SoundRow
          label="While working"
          value={sounds.work}
          onChange={(v) => set('work', v)}
          previewing={preview === 'work'}
          onPreview={() => onPreview(preview === 'work' ? null : 'work')}
        />
        <SoundRow
          label="During breaks"
          value={sounds.break}
          onChange={(v) => set('break', v)}
          previewing={preview === 'break'}
          onPreview={() => onPreview(preview === 'break' ? null : 'break')}
        />

        {usesYoutube && (
          <label className="field yt-field">
            <span className="field-label">
              YouTube link <span className="field-hint">any video or live stream</span>
            </span>
            <div className="yt-input-row">
              <input
                className={`text-input ${ytValid ? '' : 'invalid'}`}
                type="url"
                placeholder={DEFAULT_YOUTUBE}
                value={sounds.youtube}
                onChange={(e) => set('youtube', e.target.value)}
              />
              <button type="button" className="chip" onClick={() => set('youtube', DEFAULT_YOUTUBE)}>
                Lofi radio
              </button>
            </div>
            {!ytValid && <span className="field-error">That doesn't look like a YouTube link.</span>}
            <span className="field-hint">
              Live streams sometimes move to a new link. If the player says "unavailable", paste the current one.
            </span>
          </label>
        )}

        <div className="sound-row inline">
          <span className="field-label">Volume</span>
          <input
            className="slider"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={sounds.volume}
            onChange={(e) => set('volume', Number(e.target.value))}
            aria-label="Volume"
            style={{ '--fill': `${sounds.volume * 100}%` }}
          />
          <span className="slider-value">{Math.round(sounds.volume * 100)}%</span>
        </div>

        <div className="switch-row tight">
          <span className="field-label">Chime when a session ends</span>
          <button
            type="button"
            className={`switch ${sounds.chime ? 'on' : ''}`}
            role="switch"
            aria-checked={sounds.chime}
            aria-label="Chime when a session ends"
            onClick={() => set('chime', !sounds.chime)}
          >
            <span className="switch-knob" />
          </button>
        </div>
      </div>
    </section>
  );
}
