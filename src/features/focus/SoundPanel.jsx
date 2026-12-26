import { SOUND_OPTIONS } from '../../lib/ambience.js';
import { Switch } from '../../ui/Controls.jsx';
import Icon from '../../ui/Icon.jsx';
import { DEFAULT_YOUTUBE, youtubeId } from '../../lib/sounds.js';

function SoundRow({ label, value, onChange, onPreview, previewing }) {
  const canPreview = value !== 'off' && value !== 'youtube';
  return (
    <div className="u-col u-gap-2">
      <span className="ui-label">{label}</span>
      <div className="u-flex u-wrap u-gap-2" role="radiogroup" aria-label={`${label} sound`}>
        {SOUND_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            className="ui-chip"
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </button>
        ))}
        <button
          type="button"
          className={`ui-chip u-push ${previewing ? 'ui-chip--active' : ''}`}
          disabled={!canPreview}
          onClick={onPreview}
          title={canPreview ? 'Listen for 6 seconds' : 'Nothing to preview'}
        >
          <Icon name={previewing ? 'pause' : 'play'} />
          {previewing ? 'Stop' : 'Preview'}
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
    <section className="ui-card">
      <header className="ui-card__head">
        <h2 className="ui-card__title">Sounds</h2>
        <span className="ui-card__meta">plays while the timer runs</span>
      </header>

      <div className="u-col u-gap-5">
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
          <label className="ui-field">
            <span className="ui-label">
              YouTube link <span className="ui-hint">any video or live stream</span>
            </span>
            <div className="u-flex u-gap-2">
              <input
                className="ui-input"
                aria-invalid={!ytValid}
                type="url"
                placeholder={DEFAULT_YOUTUBE}
                value={sounds.youtube}
                onChange={(e) => set('youtube', e.target.value)}
              />
              <button type="button" className="ui-btn ui-btn--sm" onClick={() => set('youtube', DEFAULT_YOUTUBE)}>
                Lofi radio
              </button>
            </div>
            {!ytValid && <span className="u-text-sm u-accent">That doesn't look like a YouTube link.</span>}
            <span className="ui-hint">
              Live streams sometimes move to a new link. If the player says "unavailable", paste the current one.
            </span>
          </label>
        )}

        <div className="u-flex u-gap-3">
          <span className="ui-label">Volume</span>
          <input
            className="ui-slider"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={sounds.volume}
            onChange={(e) => set('volume', Number(e.target.value))}
            aria-label="Volume"
            style={{ '--fill': `${sounds.volume * 100}%` }}
          />
          <span className="u-tabular u-text-sm u-soft">{Math.round(sounds.volume * 100)}%</span>
        </div>

        <div className="u-flex u-between u-gap-3">
          <span className="ui-label">Chime when a session ends</span>
          <Switch label="Chime when a session ends" checked={sounds.chime} onChange={(on) => set('chime', on)} />
        </div>
      </div>
    </section>
  );
}
