// All times are stored in seconds.
export const LIMITS = {
  focusSec: [5, 180 * 60],
  breakSec: [5, 120 * 60],
  rounds: [1, 12],
  ladderStep: [0, 30], // minutes
};

export const DEFAULT_PLAN = { focusSec: 25 * 60, breakSec: 5 * 60, rounds: 4, ladderStep: 0, autoStart: true };

export const PRESETS = {
  classic: { label: 'Classic 25 / 5', plan: { focusSec: 1500, breakSec: 300, rounds: 4, ladderStep: 0, autoStart: true } },
  ladder: { label: 'Ladder 10 → 1', plan: { focusSec: 600, breakSec: 120, rounds: 10, ladderStep: 1, autoStart: true } },
  deep: { label: 'Deep 50 / 10', plan: { focusSec: 3000, breakSec: 600, rounds: 3, ladderStep: 0, autoStart: true } },
};

/** Work length (seconds) of round `i` (0-based); shrinks by ladderStep minutes, never below 1 min. */
export const focusFor = (plan, i) =>
  Math.max(Math.min(60, plan.focusSec), plan.focusSec - i * plan.ladderStep * 60);

const clamp = (v, [lo, hi], fallback) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
};

export function normalizePlan(p, fallback = DEFAULT_PLAN) {
  return {
    focusSec: clamp(p.focusSec, LIMITS.focusSec, fallback.focusSec),
    breakSec: clamp(p.breakSec, LIMITS.breakSec, fallback.breakSec),
    rounds: clamp(p.rounds, LIMITS.rounds, fallback.rounds),
    ladderStep: clamp(p.ladderStep, LIMITS.ladderStep, fallback.ladderStep),
    autoStart: p.autoStart === undefined ? fallback.autoStart : Boolean(p.autoStart),
  };
}

export function loadPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem('pomodoro-plan'));
    if (!saved) return DEFAULT_PLAN;
    // migrate the older minutes-based format
    if (saved.focusSec === undefined && saved.focus !== undefined) {
      saved.focusSec = saved.focus * 60;
      saved.breakSec = saved.break * 60;
    }
    return normalizePlan(saved);
  } catch {
    return DEFAULT_PLAN;
  }
}

export function savePlan(plan) {
  localStorage.setItem('pomodoro-plan', JSON.stringify(plan));
}

// ---- form draft <-> plan --------------------------------------------------
export const planToDraft = (p) => ({
  workMin: String(Math.floor(p.focusSec / 60)),
  workSec: String(p.focusSec % 60).padStart(2, '0'),
  breakMin: String(Math.floor(p.breakSec / 60)),
  breakSec: String(p.breakSec % 60).padStart(2, '0'),
  rounds: String(p.rounds),
  ladderStep: String(p.ladderStep),
  autoStart: p.autoStart,
});

const num = (v) => (Number.isFinite(Number(v)) && v !== '' ? Number(v) : 0);

export const draftToPlan = (d) => ({
  focusSec: num(d.workMin) * 60 + num(d.workSec),
  breakSec: num(d.breakMin) * 60 + num(d.breakSec),
  rounds: d.rounds,
  ladderStep: d.ladderStep,
  autoStart: d.autoStart,
});

export const planEquals = (a, b) =>
  ['focusSec', 'breakSec', 'rounds', 'ladderStep', 'autoStart'].every((k) => String(a[k]) === String(b[k]));

/** 1500 → "25m", 90 → "1:30", 45 → "0:45" */
export const shortDuration = (sec) =>
  sec % 60 === 0 ? `${sec / 60}m` : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
