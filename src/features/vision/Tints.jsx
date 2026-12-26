import { TINTS } from '../../lib/habits.js';

const label = (name) => name[0].toUpperCase() + name.slice(1);

/** The six colours of the app as round swatches. */
export default function Tints({ value, onChange }) {
  return TINTS.map((name) => (
    <button
      key={name}
      type="button"
      className={`vision-tint u-tint-${name}`}
      aria-pressed={value === name}
      aria-label={label(name)}
      title={label(name)}
      onClick={() => onChange(name)}
    />
  ));
}
