import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Drift-free reverse countdown.
 * Stores an absolute end timestamp and derives the remaining time from Date.now(),
 * so the clock stays correct even when the tab is throttled in the background.
 */
export function useCountdown(initialMs) {
  const [durationMs, setDurationMs] = useState(initialMs);
  const [remainingMs, setRemainingMs] = useState(initialMs);
  const [status, setStatus] = useState('idle'); // idle | running | paused | done
  const endAtRef = useRef(null);

  useEffect(() => {
    if (status !== 'running') return undefined;
    const tick = () => {
      const left = Math.max(0, endAtRef.current - Date.now());
      setRemainingMs(left);
      if (left === 0) {
        endAtRef.current = null;
        setStatus('done');
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [status]);

  const start = useCallback(() => {
    if (status === 'running') return;
    const fromMs = status === 'done' || remainingMs <= 0 ? durationMs : remainingMs;
    endAtRef.current = Date.now() + fromMs;
    setRemainingMs(fromMs);
    setStatus('running');
  }, [status, remainingMs, durationMs]);

  const pause = useCallback(() => {
    if (endAtRef.current == null) return;
    setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
    endAtRef.current = null;
    setStatus('paused');
  }, []);

  const reset = useCallback(() => {
    endAtRef.current = null;
    setRemainingMs(durationMs);
    setStatus('idle');
  }, [durationMs]);

  const setDuration = useCallback((ms) => {
    endAtRef.current = null;
    setDurationMs(ms);
    setRemainingMs(ms);
    setStatus('idle');
  }, []);

  /** Set a new duration and start running immediately (used for auto-start phases). */
  const startWith = useCallback((ms) => {
    endAtRef.current = Date.now() + ms;
    setDurationMs(ms);
    setRemainingMs(ms);
    setStatus('running');
  }, []);

  return { durationMs, remainingMs, status, start, pause, reset, setDuration, startWith };
}

export function formatClock(ms) {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
