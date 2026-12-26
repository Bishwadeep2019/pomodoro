import { useState } from 'react';
import { useFocus, usePlanner, useShell } from '../../state/Provider.jsx';
import { Segmented, Stepper, Switch } from '../../ui/Controls.jsx';
import Dialog from '../../ui/Dialog.jsx';

export const LIGHTS = [
  { id: 'auto', label: 'Follow the clock', icon: 'auto' },
  { id: 'dawn', label: 'Dawn', icon: 'sunrise' },
  { id: 'day', label: 'Day', icon: 'sun' },
  { id: 'dusk', label: 'Dusk', icon: 'sunset' },
  { id: 'night', label: 'Night', icon: 'moon' },
];

function ClearConfirm({ onBack, onClear }) {
  const { tasks, habits } = usePlanner();
  const { coffee } = useFocus();
  return (
    <Dialog
      role="alertdialog"
      title="Clear all data?"
      text={`This removes ${tasks.length} tasks, ${habits.length} habits and their history, your vision board, ${coffee} coffees and all settings. It can't be undone.`}
      onClose={onBack}
      actions={
        <>
          <button type="button" className="ui-btn" data-autofocus onClick={onBack}>
            Keep my data
          </button>
          <button type="button" className="ui-btn ui-btn--danger" onClick={onClear}>
            Clear data
          </button>
        </>
      }
    />
  );
}

export default function SettingsDialog({ onClose }) {
  const { prefs, setPrefs, removeSamples } = usePlanner();
  const { soundOn, toggleSound } = useFocus();
  const { clearAll, sampleCount } = useShell();
  const [clearing, setClearing] = useState(false);

  if (clearing) return <ClearConfirm onBack={() => setClearing(false)} onClear={clearAll} />;
  return (
    <Dialog
      title="Settings"
      onClose={onClose}
      actions={
        <button type="button" className="ui-btn ui-btn--primary" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className="u-col u-gap-5 u-mt-5">
        <label className="ui-field">
          <span className="ui-label">What should I call you?</span>
          <input
            className="ui-input"
            value={prefs.name}
            maxLength={30}
            autoComplete="off"
            placeholder="Your name (optional)"
            onChange={(e) => setPrefs({ name: e.target.value })}
          />
        </label>
        <div className="u-flex u-wrap u-between u-gap-3">
          <span className="ui-label">Light on the pond</span>
          <Segmented label="Light on the pond" options={LIGHTS} value={prefs.time} onChange={(time) => setPrefs({ time })} />
        </div>
        <div className="u-flex u-between u-gap-3">
          <span className="ui-label">Glasses of water a day</span>
          <Stepper label="glasses of water a day" value={prefs.waterGoal} min={1} max={20} onChange={(waterGoal) => setPrefs({ waterGoal })} />
        </div>
        <div className="u-flex u-between u-gap-3">
          <span className="ui-label">Sound</span>
          <Switch label="Sound" checked={soundOn} onChange={toggleSound} />
        </div>
        <div className="u-flex u-wrap u-gap-2">
          {sampleCount > 0 && (
            <button type="button" className="ui-btn ui-btn--sm" onClick={removeSamples}>
              Remove samples
            </button>
          )}
          <button type="button" className="ui-btn ui-btn--sm" onClick={() => setClearing(true)}>
            Clear all data
          </button>
        </div>
      </div>
    </Dialog>
  );
}
