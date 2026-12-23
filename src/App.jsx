import { useCallback, useEffect, useRef, useState } from 'react';
import { useCountdown, formatClock } from './hooks/useCountdown.js';
import { playChime, unlockAudio } from './lib/audio.js';
import { SOUND_OPTIONS, playAmbience, setAmbienceVolume, stopAmbience } from './lib/ambience.js';
import { DEFAULT_SOUNDS, loadSounds, saveSounds, youtubeId } from './lib/sounds.js';
import {
  DEFAULT_PLAN,
  PRESETS,
  draftToPlan,
  focusFor,
  loadPlan,
  normalizePlan,
  planEquals,
  planToDraft,
  savePlan,
} from './lib/plan.js';
import ProgressRing from './components/ProgressRing.jsx';
import MinuteLadder from './components/MinuteLadder.jsx';
import SessionLadder from './components/SessionLadder.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import SoundPanel from './components/SoundPanel.jsx';
import YouTubePlayer from './components/YouTubePlayer.jsx';
import Mascot from './components/Mascot.jsx';
import CoffeeToast from './components/CoffeeToast.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import EmberFx from './components/EmberFx.jsx';
import StreamFx from './components/StreamFx.jsx';
import FlowMeter, { flowStage, flowThresholds } from './components/FlowMeter.jsx';

const COFFEE_KEY = 'pomodoro-coffee';
const SOUND_KEY = 'pomodoro-sound';
const DEFAULT_TITLE = 'Code-chan Pomodoro';
const SEC = 1000;
const HOLD_MS = 2400; // chime plays, clock holds 00:00, then the next phase starts
const PREVIEW_MS = 6000;

const LINES = {
  idle: 'Ready to ship something today?',
  focus: 'Work mode. Notifications muted, brain warming up.',
  focusDeep: 'Getting focused… I can see the gears turning.',
  flow: "You're in the zone. I'll stay quiet.",
  break: 'Coffee in hand. Breathe in… breathe out.',
  breakIdle: 'Your break is ready whenever you are. Hit start.',
  paused: "Paused. I'll keep your seat warm.",
  workDone: 'Ding! Work session done — wrapping up…',
  breakDone: "Break's over — let's get back to it!",
  coffee: "Mission complete! Here's your coffee.",
  planDone: 'Every round done. Go stretch and touch some grass.',
};

const soundLabel = (id) => SOUND_OPTIONS.find((o) => o.id === id)?.label ?? 'Off';

export default function App() {
  // ---- plan & session ----------------------------------------------------
  const [plan, setPlan] = useState(loadPlan);
  const [draft, setDraft] = useState(() => planToDraft(plan));
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('focus'); // focus (work) | break
  const [planComplete, setPlanComplete] = useState(false);

  const timer = useCountdown(focusFor(plan, 0) * SEC);
  const { durationMs, remainingMs, status } = timer;

  const [coffee, setCoffee] = useState(() => Number(localStorage.getItem(COFFEE_KEY)) || 0);
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off');
  const [sounds, setSounds] = useState(loadSounds);
  const [preview, setPreview] = useState(null); // 'work' | 'break' | null
  const [toast, setToast] = useState(null);
  const [announce, setAnnounce] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const closeConfirm = useCallback(() => setConfirmOpen(false), []);

  // ---- flow streak: uninterrupted running time in the current work session --
  const streakStartRef = useRef(null);
  const workRunning = phase === 'focus' && status === 'running';
  useEffect(() => {
    if (workRunning) {
      if (streakStartRef.current == null) streakStartRef.current = Date.now();
    } else {
      streakStartRef.current = null; // pause / reset / skip / break all break the streak
    }
  }, [workRunning]);
  const streakMs = workRunning && streakStartRef.current ? Date.now() - streakStartRef.current : 0;

  // ---- phase transitions -------------------------------------------------
  const begin = (ms, auto) => (auto ? timer.startWith(ms) : timer.setDuration(ms));

  const goNext = (completed) => {
    if (phase === 'focus') {
      if (completed) {
        setCoffee((c) => {
          const next = c + 1;
          localStorage.setItem(COFFEE_KEY, String(next));
          return next;
        });
        setToast({ id: Date.now(), title: 'Mission complete', body: 'Coffee earned. Enjoy your break.' });
        setAnnounce('Work session complete. You earned a coffee. Break time.');
      }
      setPhase('break');
      begin(plan.breakSec * SEC, plan.autoStart);
      return;
    }
    if (round + 1 >= plan.rounds) {
      setPlanComplete(true);
      setRound(0);
      setPhase('focus');
      timer.setDuration(focusFor(plan, 0) * SEC);
      setAnnounce('All rounds complete.');
      return;
    }
    const next = round + 1;
    setRound(next);
    setPhase('focus');
    setAnnounce('Break over. Back to work.');
    begin(focusFor(plan, next) * SEC, plan.autoStart);
  };
  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;

  // countdown hit 00:00 → background sound stops, chime, hold, then next phase
  useEffect(() => {
    if (status !== 'done') return undefined;
    if (soundOn && sounds.chime) playChime(phase === 'focus' ? 'work' : 'break');
    const id = setTimeout(() => goNextRef.current(true), HOLD_MS);
    return () => clearTimeout(id); // Reset / Skip during the hold cancels it
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- phase colours ------------------------------------------------------
  useEffect(() => {
    document.documentElement.dataset.phase = phase;
  }, [phase]);

  // ---- background sound ---------------------------------------------------
  const activeSound = phase === 'focus' ? sounds.work : sounds.break;
  const ytId = youtubeId(sounds.youtube);
  const usesYoutube = Boolean(ytId) && (sounds.work === 'youtube' || sounds.break === 'youtube');
  const youtubePlaying = soundOn && status === 'running' && activeSound === 'youtube' && !preview;

  useEffect(() => {
    const want = preview ? sounds[preview] : soundOn && status === 'running' ? activeSound : null;
    if (want && want !== 'off' && want !== 'youtube') playAmbience(want);
    else stopAmbience();
  }, [preview, sounds, soundOn, status, activeSound]);

  useEffect(() => setAmbienceVolume(sounds.volume), [sounds.volume]);

  useEffect(() => {
    if (!preview) return undefined;
    const id = setTimeout(() => setPreview(null), PREVIEW_MS);
    return () => clearTimeout(id);
  }, [preview]);

  useEffect(() => () => stopAmbience(), []);

  const updateSounds = (next) => {
    unlockAudio();
    setSounds(next);
    saveSounds(next);
  };
  const startPreview = (which) => {
    unlockAudio();
    setPreview(which);
  };

  // ---- toast auto-hide ----------------------------------------------------
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  // ---- tab title ---------------------------------------------------------
  const phaseName = phase === 'break' ? 'Break' : 'Work';
  useEffect(() => {
    if (status === 'running' || status === 'paused') {
      const icon = status === 'running' ? '▶' : '❚❚';
      document.title = `${icon} ${formatClock(remainingMs)} · ${phaseName} ${round + 1}/${plan.rounds}`;
    } else if (status === 'done') {
      document.title = `🔔 ${phaseName} complete`;
    } else {
      document.title = DEFAULT_TITLE;
    }
  }, [remainingMs, status, phaseName, round, plan.rounds]);

  // ---- actions -----------------------------------------------------------
  const startPause = () => {
    unlockAudio();
    if (status === 'done') return; // the next phase is about to start
    if (status === 'running') {
      timer.pause();
      return;
    }
    if (planComplete) setPlanComplete(false);
    timer.start();
  };

  const reset = () => timer.reset();

  const skip = () => {
    unlockAudio();
    if (planComplete) setPlanComplete(false);
    goNext(status === 'done'); // skipping the 00:00 hold still counts the finished session
  };

  const applyPlan = (next) => {
    const clean = normalizePlan(next, plan);
    setPlan(clean);
    setDraft(planToDraft(clean));
    savePlan(clean);
    setRound(0);
    setPhase('focus');
    setPlanComplete(false);
    timer.setDuration(focusFor(clean, 0) * SEC);
    setAnnounce('Settings saved. Restarted at round 1.');
  };

  const saveDraft = () => applyPlan(draftToPlan(draft));
  const choosePreset = (key) => applyPlan(PRESETS[key].plan);
  const editDraft = (name, value) => setDraft((d) => ({ ...d, [name]: value }));

  const toggleSound = () => {
    unlockAudio();
    setSoundOn((on) => {
      localStorage.setItem(SOUND_KEY, on ? 'off' : 'on');
      return !on;
    });
  };

  const clearAllData = () => {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('pomodoro-'))
      .forEach((k) => localStorage.removeItem(k));
    stopAmbience();
    setPreview(null);
    setSoundOn(true);
    setSounds(DEFAULT_SOUNDS);
    setCoffee(0);
    setToast(null);
    setPlan(DEFAULT_PLAN);
    setDraft(planToDraft(DEFAULT_PLAN));
    setRound(0);
    setPhase('focus');
    setPlanComplete(false);
    timer.setDuration(focusFor(DEFAULT_PLAN, 0) * SEC);
    setAnnounce('All data cleared.');
    setConfirmOpen(false);
  };

  // ---- keyboard shortcuts (ref keeps handlers fresh without re-binding) --
  const keys = useRef({});
  keys.current = { startPause, reset, skip, saveDraft, confirmOpen };
  useEffect(() => {
    const onKey = (e) => {
      if (keys.current.confirmOpen) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        keys.current.saveDraft();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        keys.current.startPause();
      } else if (e.key.toLowerCase() === 'r') keys.current.reset();
      else if (e.key.toLowerCase() === 's') keys.current.skip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---- derived view state ------------------------------------------------
  const isBreak = phase === 'break';
  const stage = flowStage(streakMs, durationMs);
  const flowLevel = workRunning ? Math.min(1, streakMs / flowThresholds(durationMs)[1]) : 0;
  const stageName = ['Warming up', 'Getting focused', 'In flow'][stage];
  let mood = 'idle';
  let bubble = LINES.idle;
  if (planComplete) [mood, bubble] = ['done', LINES.planDone];
  else if (status === 'done') [mood, bubble] = ['done', isBreak ? LINES.breakDone : LINES.workDone];
  else if (toast) [mood, bubble] = ['done', LINES.coffee];
  else if (status === 'running')
    [mood, bubble] = isBreak ? ['break', LINES.break] : ['focus', [LINES.focus, LINES.focusDeep, LINES.flow][stage]];
  else if (status === 'paused') [mood, bubble] = ['paused', LINES.paused];
  else if (isBreak) [mood, bubble] = ['break', LINES.breakIdle];

  const progress = durationMs ? 1 - remainingMs / durationMs : 0;
  const primaryLabel =
    status === 'running' ? 'Pause' : status === 'paused' ? 'Resume' : status === 'done' ? 'Next…' : 'Start';
  const dirty = !planEquals(normalizePlan(draftToPlan(draft), plan), plan);

  let soundStatus = '♪ Muted';
  if (soundOn) {
    soundStatus =
      status === 'running' && activeSound !== 'off'
        ? `♪ ${soundLabel(activeSound)} playing`
        : `♪ Work: ${soundLabel(sounds.work)} · Break: ${soundLabel(sounds.break)}`;
  }

  return (
    <>
      {isBreak ? <StreamFx flow={0.7} /> : <EmberFx flow={flowLevel} />}

      <div className={`app status-${status} phase-${phase}`}>
        {/* ---------------- top bar ---------------- */}
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark">◐</span>
            <span className="brand-name">
              Code-chan <strong>Pomodoro</strong>
            </span>
          </div>

          <div className="phase-switch" aria-label={`Current phase: ${phaseName}`}>
            <span className={!isBreak ? 'active' : ''}>Work</span>
            <span className={isBreak ? 'active' : ''}>Break</span>
          </div>

          <div className="tb-right">
            <span className="coffee-count" title="Coffees earned (finished work sessions)">
              <span aria-hidden="true">☕</span> <strong>{coffee}</strong>
              <span className="cc-label">{coffee === 1 ? 'coffee' : 'coffees'}</span>
            </span>
            <button
              className={`icon-btn ${soundOn ? 'on' : ''}`}
              onClick={toggleSound}
              aria-pressed={soundOn}
              title={soundOn ? 'Mute all sound' : 'Turn sound on'}
            >
              {soundOn ? '♪ Sound on' : '♪ Muted'}
            </button>
            <button className="icon-btn icon-btn-danger" onClick={() => setConfirmOpen(true)}>
              Clear data
            </button>
          </div>
        </header>

        {/* ---------------- workspace ---------------- */}
        <main className="workspace">
          <div className="col">
            <section className="pane timer-pane">
              <header className="pane-head">
                <h2>
                  <span className="phase-name">{phaseName}</span>
                  <span className="phase-sub"> · {isBreak ? 'step away from the screen' : 'ship one thing'}</span>
                </h2>
                <span className="pane-meta">
                  Round {round + 1} of {plan.rounds}
                </span>
              </header>

              <div className="clock-wrap">
                {isBreak && <span className="breath" aria-hidden="true" />}
                <ProgressRing fraction={durationMs ? remainingMs / durationMs : 0}>
                  <div
                    className="clock"
                    role="timer"
                    aria-live="off"
                    aria-label={`${formatClock(remainingMs)} remaining`}
                  >
                    {formatClock(remainingMs)}
                  </div>
                  <div className="clock-sub">
                    <span className={`state-pill ${status}`}>
                      <i className="state-dot" />
                      {planComplete
                        ? 'all rounds done'
                        : status === 'idle'
                          ? 'ready'
                          : status === 'done'
                            ? `${phaseName.toLowerCase()} complete`
                            : status}
                    </span>
                  </div>
                  {isBreak && status === 'running' && (
                    <div className="breath-text" aria-hidden="true">
                      <span className="bt-in">breathe in</span>
                      <span className="bt-out">breathe out</span>
                    </div>
                  )}
                </ProgressRing>
              </div>

              <div className="controls">
                <button className="btn btn-primary" onClick={startPause} disabled={status === 'done'}>
                  {primaryLabel} <kbd>Space</kbd>
                </button>
                <button className="btn" onClick={reset} disabled={status === 'idle'}>
                  Reset <kbd>R</kbd>
                </button>
                <button className="btn" onClick={skip}>
                  Skip <kbd>S</kbd>
                </button>
              </div>

              {!isBreak && (
                <FlowMeter streakMs={streakMs} workMs={durationMs} running={workRunning} paused={status === 'paused'} />
              )}
              <MinuteLadder durationMs={durationMs} remainingMs={remainingMs} status={status} />
            </section>

            <section className="pane companion">
              <Mascot mood={mood} />
              <div className="bubble" key={bubble}>
                <span className="bubble-name">Code-chan</span>
                {bubble}
              </div>
            </section>
          </div>

          <div className="col">
            <SoundPanel sounds={sounds} onChange={updateSounds} preview={preview} onPreview={startPreview} />
            {usesYoutube && <YouTubePlayer videoId={ytId} playing={youtubePlaying} volume={sounds.volume} />}
            <SettingsPanel draft={draft} dirty={dirty} onChange={editDraft} onSave={saveDraft} onPreset={choosePreset} />
            <SessionLadder plan={plan} round={round} phase={phase} planComplete={planComplete} progress={progress} />
          </div>
        </main>

        {/* ---------------- status bar ---------------- */}
        <footer className="statusbar">
          <span className="sb-item sb-strong">
            <span className="sb-dot">●</span> {phaseName}
          </span>
          {workRunning && <span className="sb-item">Flow: {stageName}</span>}
          <span className="sb-item">
            Round {round + 1}/{plan.rounds}
          </span>
          <span className="sb-item">☕ {coffee}</span>
          <span className="sb-spacer" />
          <span className="sb-item">{soundStatus}</span>
        </footer>
      </div>

      <CoffeeToast toast={toast} onClose={() => setToast(null)} />
      <ConfirmDialog
        open={confirmOpen}
        title="Clear all data?"
        confirmLabel="Clear data"
        onConfirm={clearAllData}
        onCancel={closeConfirm}
      >
        <p>This resets the app to a fresh start. It removes:</p>
        <ul className="dialog-list">
          <li>
            <strong>{coffee}</strong> {coffee === 1 ? 'coffee' : 'coffees'} earned
          </li>
          <li>your saved session settings (back to 25 / 5 × 4)</li>
          <li>your sound choices and YouTube link</li>
          <li>the current session</li>
        </ul>
        <p className="dialog-warn">This can't be undone.</p>
      </ConfirmDialog>
      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
    </>
  );
}
