import { useEffect, useRef } from 'react';
import { useFocus } from '../../state/Provider.jsx';
import Icon from '../../ui/Icon.jsx';
import Companion from './Companion.jsx';
import LinkedItem from './LinkedItem.jsx';
import SessionLadder from './SessionLadder.jsx';
import SettingsPanel from './SettingsPanel.jsx';
import SoundPanel from './SoundPanel.jsx';
import TimerCard from './TimerCard.jsx';
import './focus.scss';

const TYPING = ['INPUT', 'TEXTAREA', 'SELECT'];

/** Space, R, S and Ctrl+S, only while this page is open and no dialog is in the way. */
function useShortcuts(focus) {
  const latest = useRef(focus);
  latest.current = focus;
  useEffect(() => {
    const onKey = (e) => {
      if (document.querySelector('.ui-dialog')) return;
      const { startPause, reset, skip, saveDraft } = latest.current;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 's') {
        e.preventDefault();
        saveDraft();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || TYPING.includes(e.target.tagName)) return;
      if (e.code === 'Space') {
        if (e.target.tagName === 'BUTTON') return; // Space presses the button itself
        e.preventDefault();
        startPause();
      } else if (key === 'r') reset();
      else if (key === 's') skip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** The Pomodoro timer. All of its state lives in state/usePomodoro.js, so it runs on every page. */
export default function FocusPage() {
  const focus = useFocus();
  useShortcuts(focus);
  const { isBreak, coffee, soundOn, toggleSound, plan, round, phase, planComplete, durationMs, remainingMs } = focus;

  return (
    <main className="page focus">
      <header className="page__head">
        <h1 className="page__title u-grow">Focus</h1>
        <div className="ui-segmented" role="img" aria-label={`Current phase: ${isBreak ? 'Break' : 'Work'}`}>
          <span className={`ui-segmented__item ${isBreak ? '' : 'ui-segmented__item--active'}`}>Work</span>
          <span className={`ui-segmented__item ${isBreak ? 'ui-segmented__item--active' : ''}`}>Break</span>
        </div>
        <span className="ui-chip focus__coffee" title="Coffees earned (finished work sessions)">
          <Icon name="cup" />
          <strong>{coffee}</strong> <span className="u-hide-below-sm">{coffee === 1 ? 'coffee' : 'coffees'}</span>
        </span>
        <button type="button" className="ui-btn ui-btn--sm" aria-pressed={soundOn} aria-label="Sound" onClick={toggleSound}>
          <Icon name={soundOn ? 'sound' : 'mute'} />
          <span className="u-hide-below-sm">{soundOn ? 'Sound on' : 'Muted'}</span>
        </button>
      </header>

      <div className="focus__columns">
        <div className="focus__column">
          <LinkedItem />
          <TimerCard focus={focus} />
          <Companion focus={focus} />
          <SessionLadder
            plan={plan}
            round={round}
            phase={phase}
            planComplete={planComplete}
            progress={durationMs ? 1 - remainingMs / durationMs : 0}
          />
        </div>
        <div className="focus__column">
          <SoundPanel sounds={focus.sounds} onChange={focus.setSounds} preview={focus.preview} onPreview={focus.startPreview} />
          <SettingsPanel
            draft={focus.draft}
            dirty={focus.dirty}
            onChange={focus.editDraft}
            onSave={focus.saveDraft}
            onPreset={focus.choosePreset}
          />
        </div>
      </div>
    </main>
  );
}
