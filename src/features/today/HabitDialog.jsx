import { useId, useState } from 'react';
import { HABIT_ICONS, KINDS, TINTS, isDue, valueOn } from '../../lib/habits.js';
import { usePlanner } from '../../state/Provider.jsx';
import { Segmented, Stepper } from '../../ui/Controls.jsx';
import Dialog from '../../ui/Dialog.jsx';
import Icon from '../../ui/Icon.jsx';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const KIND_OPTIONS = Object.entries(KINDS).map(([id, { label }]) => ({ id, label }));
/** Sensible numbers for a kind that was just picked. */
const DEFAULTS = { check: {}, count: { target: 10, step: 1, unit: 'times' }, time: { target: 25, step: 5 } };
const NEW_HABIT = { name: '', icon: 'leaf', tint: 'mint', kind: 'check', target: 1, step: 1, unit: '', days: [0, 1, 2, 3, 4, 5, 6], time: '' };

/** A row of buttons where one is chosen. */
function Picker({ label, options, value, onChange, className, render }) {
  return (
    <div className="ui-field">
      <span className="ui-label" aria-hidden="true">
        {label}
      </span>
      <div className={className} role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o} type="button" className={`pick ${render ? '' : `pick--tint u-tint-${o}`}`} aria-pressed={value === o} aria-label={o} title={o} onClick={() => onChange(o)}>
            {render ? render(o) : value === o && <Icon name="check" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function NumberField({ label, value, max, onChange }) {
  return (
    <label className="ui-field">
      <span className="ui-label">{label}</span>
      <input className="ui-input" type="number" inputMode="numeric" min={1} max={max} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** Add a habit, or change or delete one. Changes are kept only when you save. */
export default function HabitDialog({ habit, onClose }) {
  const { today, habitLog, addHabit, updateHabit, deleteHabit, setHabitValue } = usePlanner();
  const isNew = !habit.id;
  const formId = useId();
  const [form, setForm] = useState({ ...NEW_HABIT, ...habit });
  const [missing, setMissing] = useState(false);
  const set = (fields) => setForm((f) => ({ ...f, ...fields }));
  const counts = form.kind !== 'check';
  const value = isNew ? 0 : valueOn(habitLog, habit, today);

  const toggleDay = (d) => {
    const days = form.days.includes(d) ? form.days.filter((x) => x !== d) : [...form.days, d];
    if (days.length) set({ days }); // at least one day stays
  };

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setMissing(true);
      document.getElementById(`${formId}-name`).focus();
      return;
    }
    const spare = DEFAULTS[form.kind];
    const fields = { ...form, target: form.target || spare.target, step: form.step || spare.step };
    if (isNew) addHabit(fields);
    else updateHabit(habit.id, fields);
    onClose();
  };

  return (
    <Dialog
      title={isNew ? 'New habit' : 'Edit habit'}
      width={520}
      onClose={onClose}
      actions={
        <>
          {!isNew && (
            <button
              type="button"
              className="ui-btn ui-btn--quiet habit-form__delete"
              onClick={() => {
                deleteHabit(habit);
                onClose();
              }}
            >
              <Icon name="trash" />
              Delete
            </button>
          )}
          <button type="button" className="ui-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={formId} className="ui-btn ui-btn--primary">
            {isNew ? 'Add habit' : 'Save'}
          </button>
        </>
      }
    >
      <form id={formId} className="habit-form" onSubmit={save} noValidate>
        <div className="ui-field">
          <label className="ui-label" htmlFor={`${formId}-name`}>
            Name
          </label>
          <div className="u-flex u-gap-3">
            <span className={`habit-form__preview u-tint-${form.tint}`} aria-hidden="true">
              <Icon name={form.icon} />
            </span>
            <input
              id={`${formId}-name`}
              className="ui-input"
              value={form.name}
              maxLength={60}
              autoComplete="off"
              placeholder="Read before bed"
              data-autofocus={isNew ? true : undefined}
              aria-invalid={missing}
              aria-describedby={missing ? `${formId}-error` : undefined}
              onChange={(e) => {
                setMissing(false);
                set({ name: e.target.value });
              }}
            />
          </div>
          {missing && (
            <span id={`${formId}-error`} className="u-text-sm u-soft" role="alert">
              Give it a name first.
            </span>
          )}
        </div>

        {!isNew && habit.kind !== 'check' && isDue(habit, today) && (
          <div className="habit-form__today">
            <span className="ui-label">
              Today so far <span className="ui-hint">{habit.unit}</span>
            </span>
            <Stepper label={`${habit.unit} today`} value={value} min={0} max={9999} step={habit.step} onChange={(v) => setHabitValue(habit, v)} />
          </div>
        )}

        <div className="habit-form__look">
          <Picker label="Icon" className="habit-form__icons" options={HABIT_ICONS} value={form.icon} onChange={(icon) => set({ icon })} render={(icon) => <Icon name={icon} />} />
          <Picker label="Colour" className="habit-form__tints" options={TINTS} value={form.tint} onChange={(tint) => set({ tint })} />
        </div>

        <div className="ui-field">
          <span className="ui-label" aria-hidden="true">
            How do you track it?
          </span>
          <div className="habit-form__kinds">
            <Segmented label="How do you track it?" options={KIND_OPTIONS} value={form.kind} onChange={(kind) => kind !== form.kind && set({ kind, ...DEFAULTS[kind] })} />
          </div>
        </div>
        {counts && (
          <div className={`habit-form__numbers u-grid-${form.kind === 'count' ? 3 : 2} u-gap-3`}>
            <NumberField label={form.kind === 'time' ? 'Minutes a day' : 'Goal a day'} max={999} value={form.target} onChange={(target) => set({ target })} />
            {form.kind === 'count' && (
              <label className="ui-field">
                <span className="ui-label">Unit</span>
                <input className="ui-input" value={form.unit} maxLength={16} placeholder="pages" onChange={(e) => set({ unit: e.target.value })} />
              </label>
            )}
            <NumberField label="Each tap adds" max={100} value={form.step} onChange={(step) => set({ step })} />
          </div>
        )}

        <div className="habit-form__when">
          <div className="ui-field">
            <span className="ui-label" aria-hidden="true">
              Days
            </span>
            <div className="habit-form__days" role="group" aria-label="Days">
              {WEEKDAYS.map((name, d) => (
                <button key={name} type="button" className="pick pick--day" aria-pressed={form.days.includes(d)} aria-label={name} onClick={() => toggleDay(d)}>
                  {name[0]}
                </button>
              ))}
            </div>
          </div>
          <label className="ui-field">
            <span className="ui-label">
              Time <span className="ui-hint">optional</span>
            </span>
            <input className="ui-input" type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} />
          </label>
        </div>
      </form>
    </Dialog>
  );
}
