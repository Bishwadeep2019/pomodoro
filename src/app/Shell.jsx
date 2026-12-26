import { Suspense, lazy, useEffect } from 'react';
import { flowThresholds } from '../features/focus/FlowMeter.jsx';
import CoffeeToast from '../features/focus/CoffeeToast.jsx';
import StartDialog from '../features/focus/StartDialog.jsx';
import YouTubePlayer from '../features/focus/YouTubePlayer.jsx';
import QuickAdd from '../features/quickadd/QuickAdd.jsx';
import Backdrop from '../features/scene/Backdrop.jsx';
import EmberFx from '../features/scene/EmberFx.jsx';
import Firecrackers from '../features/scene/Firecrackers.jsx';
import PetalBurst from '../features/scene/PetalBurst.jsx';
import StreamFx from '../features/scene/StreamFx.jsx';
import SettingsDialog from '../features/settings/SettingsDialog.jsx';
import { BRAND, TAGLINE } from '../lib/brand.js';
import { formatClock } from '../state/useCountdown.js';
import { useFocus, usePlanner, useShell } from '../state/Provider.jsx';
import ErrorBoundary from '../ui/ErrorBoundary.jsx';
import Nav, { TopBar } from './Nav.jsx';

const PAGES = {
  today: lazy(() => import('../features/today/TodayPage.jsx')),
  board: lazy(() => import('../features/board/BoardPage.jsx')),
  focus: lazy(() => import('../features/focus/FocusPage.jsx')),
  vision: lazy(() => import('../features/vision/VisionPage.jsx')),
  insights: lazy(() => import('../features/insights/InsightsPage.jsx')),
};

/** The tab title shows the clock while a session is going. */
function useTitle({ status, isBreak, remainingMs, round, plan }) {
  const phase = isBreak ? 'Break' : 'Work';
  useEffect(() => {
    if (status === 'running' || status === 'paused') {
      document.title = `${status === 'running' ? '▶' : '❚❚'} ${formatClock(remainingMs)} · ${phase} ${round + 1}/${plan.rounds}`;
    } else document.title = status === 'done' ? `🔔 ${phase} complete` : `${BRAND}: ${TAGLINE}`;
  }, [status, phase, remainingMs, round, plan.rounds]);
}

/** Koi and moving water behind every page, plus embers or slow streams on Focus. */
function Water() {
  const { theme } = useShell();
  const { workRunning, streakMs, durationMs } = useFocus();
  const flow = workRunning ? Math.min(1, streakMs / flowThresholds(durationMs)[1]) : 0;
  return (
    <>
      <Backdrop light={theme} />
      {theme === 'work' && <EmberFx flow={Math.round(flow * 20) / 20} />}
      {theme === 'rest' && <StreamFx flow={0.7} />}
    </>
  );
}

function Overlays() {
  const shell = useShell();
  const focus = useFocus();
  const { notice } = shell;
  return (
    <>
      <PetalBurst burst={shell.petals} />
      <Firecrackers burst={shell.fireworks} />
      {notice && (
        <div className="ui-notice" role="status" key={notice.id}>
          <span className="u-py-2">{notice.text}</span>
          {notice.undo && (
            <button
              type="button"
              className="ui-btn ui-btn--sm"
              onClick={() => {
                notice.undo();
                shell.closeNotice();
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
      {shell.starting && (
        <StartDialog
          key={shell.starting.id}
          item={shell.starting}
          myPlan={shell.myPlan}
          replaces={focus.status !== 'idle'}
          onPomodoro={shell.startWithPomodoro}
          onJustStart={shell.justStart}
          onCancel={shell.closeStarting}
        />
      )}
      {shell.panel === 'quickadd' && <QuickAdd onClose={shell.closePanel} />}
      {shell.panel === 'settings' && <SettingsDialog onClose={shell.closePanel} />}
      <CoffeeToast toast={focus.toast} onClose={focus.closeToast} />
      <div className="u-sr-only" aria-live="polite">
        {shell.announcement}
      </div>
    </>
  );
}

export default function Shell() {
  const { route, openQuickAdd } = usePlanner();
  const focus = useFocus();
  useTitle(focus);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      if (!document.querySelector('.ui-dialog')) openQuickAdd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openQuickAdd]);

  const Page = PAGES[route];
  const { youtube } = focus;
  const music = youtube.wanted && (route === 'focus' || focus.status !== 'idle');
  return (
    <>
      <Water />
      <Nav />
      <div className={`app app--${route} ${music ? 'app--music' : ''}`}>
        <TopBar />
        <ErrorBoundary key={route}>
          <Suspense fallback={null}>
            <Page />
          </Suspense>
        </ErrorBoundary>
      </div>
      {music && (
        <div className="music-dock">
          <YouTubePlayer videoId={youtube.id} playing={youtube.playing} volume={focus.sounds.volume} />
        </div>
      )}
      <Overlays />
    </>
  );
}
