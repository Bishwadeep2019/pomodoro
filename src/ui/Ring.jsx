/** Progress ring. `value` runs from 0 to 1; children sit in the middle. */
export default function Ring({ value, size = 64, stroke = 6, color, label, children }) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const filled = Math.min(1, Math.max(0, value || 0));
  return (
    <span
      className="ui-ring"
      style={{ width: size, height: size, ...(color && { '--ring': color }) }}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <svg className="ui-ring__art" viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle className="ui-ring__track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        {filled > 0 && (
          <circle
            className="ui-ring__value"
            cx={size / 2}
            cy={size / 2}
            r={r}
            strokeWidth={stroke}
            strokeDasharray={length}
            strokeDashoffset={length * (1 - filled)}
          />
        )}
      </svg>
      <span className="ui-ring__label">{children}</span>
    </span>
  );
}
