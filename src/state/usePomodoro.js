import { useEffect, useRef, useState } from 'react';
import { playAmbience, setAmbienceVolume, stopAmbience } from '../lib/ambience.js';
import { playChime, unlockAudio } from '../lib/audio.js';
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
} from '../lib/plan.js';
import { DEFAULT_SOUNDS, loadSounds, saveSounds, youtubeId } from '../lib/sounds.js';
import { PREFIX } from '../lib/storage.js';
import { useCountdown } from './useCountdown.js';

const COFFEE_KEY = `${PREFIX}coffee`;
const SOUND_KEY = `${PREFIX}sound`;
const SEC = 1000;
const HOLD_MS = 2400; // chime plays, clock holds 00:00, then the next phase starts
const PREVIEW_MS = 6000;

/**
 * The whole Pomodoro: plan, rounds, phases, sounds, coffees and the flow streak.
 * `link` is the task or habit a session belongs to: { kind, id } or null.
 * onSession(minutes) runs after every finished work session, onLinked(link, minutes) when it had a link.
 */
export function usePomodoro({ onSession, onLinked, announce }) {
  const [plan, setPlan] = useState(loadPlan);
  const [draft, setDraft] = useState(() => planToDraft(plan));
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('focus'); // focus (work) | break
  const [planComplete, setPlanComplete] = useState(false);
  const [link, setLink] = useState(null);
  const borrowedPlan = useRef(false); // the session runs on an item's plan, not the saved settings

  const timer = useCountdown(focusFor(plan, 0) * SEC);
  const { durationMs, remainingMs, status } = timer;

  const [coffee, setCoffee] = useState(() => Number(localStorage.getItem(COFFEE_KEY)) || 0);
  const [toast, setToast] = useState(null);
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off');
  const [sounds, setSounds] = useState(loadSounds);
  const [preview, setPreview] = useState(null); // 'work' | 'break' | null

  // ---- flow streak: uninterrupted running time in the current work session --
  const streakStartRef = useRef(null);
  const isBreak = phase === 'break';
  const workRunning = !isBreak && status === 'running';
  useEffect(() => {
    if (workRunning) {
      if (streakStartRef.current == null) streakStartRef.current = Date.now();
    } else {
      streakStartRef.current = null; // pause / reset / skip / break all break the streak
    }
  }, [workRunning]);
  const streakMs = workRunning && streakStartRef.current ? Date.now() - streakStartRef.current : 0;

  // ---- phases ---------------------------------------------------------------
  const sessionMinutes = Math.round(durationMs / 60000);
  const begin = (ms) => (plan.autoStart ? timer.startWith(ms) : timer.setDuration(ms));

  const goNext = (completed) => {
    if (!isBreak) {
      if (completed) {
        const next = coffee + 1;
        setCoffee(next);
        localStorage.setItem(COFFEE_KEY, String(next));
        onSession(sessionMinutes);
        if (link) onLinked(link, sessionMinutes);
        setToast({ id: Date.now(), title: 'Mission complete', body: 'Coffee earned. Enjoy your break.' });
        announce('Work session complete. You earned a coffee. Break time.');
      }
      setPhase('break');
      begin(plan.breakSec * SEC);
      return;
    }
    if (round + 1 >= plan.rounds) {
      setPlanComplete(true);
      setRound(0);
      setPhase('focus');
      timer.setDuration(focusFor(plan, 0) * SEC);
      announce('All rounds complete.');
      return;
    }
    setRound(round + 1);
    setPhase('focus');
    announce('Break over. Back to work.');
    begin(focusFor(plan, round + 1) * SEC);
  };
  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;

  // countdown hit 00:00 → background sound stops, chime, hold, then next phase
  useEffect(() => {
    if (status !== 'done') return undefined;
    if (soundOn && sounds.chime) playChime(isBreak ? 'break' : 'work');
    const id = setTimeout(() => goNextRef.current(true), HOLD_MS);
    return () => clearTimeout(id); // Reset / Skip during the hold cancels it
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  // ---- plan -------------------------------------------------------------------
  const setSessionPlan = (next, borrowed) => {
    borrowedPlan.current = borrowed;
    setPlan(next);
    setDraft(planToDraft(next));
  };
  const restorePlan = () => {
    const saved = loadPlan();
    setSessionPlan(saved, false);
    return saved;
  };
  const toFirstRound = () => {
    setRound(0);
    setPhase('focus');
    setPlanComplete(false);
  };
  const applyPlan = (next) => {
    const clean = normalizePlan(next, plan);
    setSessionPlan(clean, false);
    savePlan(clean);
    toFirstRound();
    timer.setDuration(focusFor(clean, 0) * SEC);
    announce('Settings saved. Restarted at round 1.');
  };

  // ---- controls ------------------------------------------------------------------
  const startPause = () => {
    unlockAudio();
    if (status === 'done') return; // the next phase is about to start
    if (status === 'running') {
      timer.pause();
      return;
    }
    if (planComplete) {
      setPlanComplete(false);
      if (borrowedPlan.current && !link) {
        timer.startWith(focusFor(restorePlan(), 0) * SEC); // the item is finished: back to the saved settings
        return;
      }
    }
    timer.start();
  };

  const skip = () => {
    unlockAudio();
    if (planComplete) setPlanComplete(false);
    goNext(status === 'done'); // skipping the 00:00 hold still counts the finished session
  };

  /** Start a fresh session for a task or habit without touching the saved settings. */
  const beginFor = (nextLink, sessionPlan) => {
    unlockAudio();
    const clean = normalizePlan(sessionPlan);
    setSessionPlan(clean, true);
    setLink(nextLink);
    toFirstRound();
    if (streakStartRef.current != null) streakStartRef.current = Date.now(); // a new session, a new streak
    timer.startWith(focusFor(clean, 0) * SEC);
  };

  /** Let go of the linked item: stop work, but let a break play out. Returns true if it stopped. */
  const release = () => {
    if (link && !isBreak && status === 'done') onLinked(link, sessionMinutes); // finished during the 00:00 hold
    setLink(null);
    if (isBreak || status === 'done') {
      setSessionPlan({ ...plan, rounds: round + 1 }, true); // this break is the last step of the session
      return false;
    }
    const saved = restorePlan();
    toFirstRound();
    timer.setDuration(focusFor(saved, 0) * SEC);
    return true;
  };

  // ---- sounds -----------------------------------------------------------------------
  const activeSound = isBreak ? sounds.break : sounds.work;
  const ytId = youtubeId(sounds.youtube);
  const usesYoutube = Boolean(ytId) && (sounds.work === 'youtube' || sounds.break === 'youtube');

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

  return {
    plan,
    draft,
    dirty: !planEquals(normalizePlan(draftToPlan(draft), plan), plan),
    round,
    phase,
    isBreak,
    planComplete,
    link,
    durationMs,
    remainingMs,
    status,
    workRunning,
    streakMs,
    coffee,
    toast,
    soundOn,
    sounds,
    activeSound,
    preview,
    youtube: { id: ytId, wanted: usesYoutube, playing: soundOn && status === 'running' && activeSound === 'youtube' && !preview },

    startPause,
    reset: timer.reset,
    skip,
    beginFor,
    release,
    unlink: () => setLink(null),
    editDraft: (name, value) => setDraft((d) => ({ ...d, [name]: value })),
    saveDraft: () => applyPlan(draftToPlan(draft)),
    choosePreset: (key) => applyPlan(PRESETS[key].plan),
    closeToast: () => setToast(null),
    setSounds: (next) => {
      unlockAudio();
      setSounds(next);
      saveSounds(next);
    },
    startPreview: (which) => {
      unlockAudio();
      setPreview(which);
    },
    toggleSound: () => {
      unlockAudio();
      localStorage.setItem(SOUND_KEY, soundOn ? 'off' : 'on');
      setSoundOn(!soundOn);
    },
    /** Back to a fresh install. Storage itself is emptied by the caller. */
    clear: () => {
      setPreview(null);
      setSoundOn(true);
      setSounds(DEFAULT_SOUNDS);
      setCoffee(0);
      setToast(null);
      setLink(null);
      setSessionPlan(DEFAULT_PLAN, false);
      toFirstRound();
      timer.setDuration(focusFor(DEFAULT_PLAN, 0) * SEC);
    },
  };
}
