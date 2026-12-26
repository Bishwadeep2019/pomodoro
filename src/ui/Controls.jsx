import Icon from './Icon.jsx';

/** Sliding choice. options: [{ id, label, icon? }]; with an icon the label is read out only. */
export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="ui-segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className="ui-segmented__item"
          aria-pressed={value === o.id}
          aria-label={o.icon ? o.label : undefined}
          title={o.icon ? o.label : undefined}
          onClick={() => onChange(o.id)}
        >
          {o.icon ? <Icon name={o.icon} /> : o.label}
        </button>
      ))}
    </div>
  );
}

/** Round tick box. onChange(checked, element) */
export function Check({ checked, onChange, label }) {
  return (
    <button
      type="button"
      className="ui-check"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => onChange(!checked, e.currentTarget)}
    >
      <Icon name="check" />
    </button>
  );
}

export function Switch({ checked, onChange, label }) {
  return (
    <button type="button" className="ui-switch" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} />
  );
}

export function Stepper({ value, min, max, step = 1, onChange, label }) {
  return (
    <div className="ui-stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="ui-btn ui-btn--icon ui-btn--sm"
        onClick={() => onChange(Math.max(min, value - step))}
        disabled={value <= min}
        aria-label={`Less: ${label}`}
      >
        <Icon name="minus" />
      </button>
      <span className="ui-stepper__value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="ui-btn ui-btn--icon ui-btn--sm"
        onClick={() => onChange(Math.min(max, value + step))}
        disabled={value >= max}
        aria-label={`More: ${label}`}
      >
        <Icon name="plus" />
      </button>
    </div>
  );
}

/** One dot per pomodoro, filled as they are finished. */
export function PomoDots({ done, total }) {
  return (
    <span className="ui-dots" role="img" aria-label={`${done} of ${total} pomodoros done`}>
      {Array.from({ length: Math.min(12, Math.max(done, total)) }, (_, i) => (
        <i key={i} className={i < done ? 'on' : ''} />
      ))}
    </span>
  );
}
