import { formatClock } from '../state/useCountdown.js';
import { useFocus, usePlanner } from '../state/Provider.jsx';
import { BRAND, TAGLINE } from '../lib/brand.js';
import BrandMark from '../ui/BrandMark.jsx';
import Icon from '../ui/Icon.jsx';

const LINKS = [
  { route: 'today', label: 'Today' },
  { route: 'board', label: 'Board' },
  { route: 'focus', label: 'Focus' },
  { route: 'vision', label: 'Vision' },
  { route: 'insights', label: 'Insights' },
];

/** The time left, shown on every page but Focus while a session is going. */
function MiniClock() {
  const { status, isBreak, remainingMs, link } = useFocus();
  const { route, go } = usePlanner();
  if (route === 'focus' || (status === 'idle' && !link)) return null;
  return (
    <button type="button" className="nav__clock" onClick={() => go('focus')} aria-label="Open the timer">
      <span className="u-text-xs u-soft">{status === 'paused' ? 'Paused' : isBreak ? 'Break' : 'Work'}</span>
      <strong>{formatClock(remainingMs)}</strong>
    </button>
  );
}

/** Phones only: name and the two actions that live in the rail on wide screens. */
export function TopBar() {
  const { openQuickAdd, openSettings } = usePlanner();
  return (
    <header className="topbar">
      <BrandMark />
      <span className="brand u-grow">
        {BRAND}
        <small>{TAGLINE}</small>
      </span>
      <button type="button" className="ui-btn ui-btn--icon topbar__button" onClick={openQuickAdd} aria-label="Quick add">
        <Icon name="plus" />
      </button>
      <button type="button" className="ui-btn ui-btn--icon topbar__button" onClick={openSettings} aria-label="Settings">
        <Icon name="settings" />
      </button>
    </header>
  );
}

/** Rail on wide screens, floating tab bar on phones. */
export default function Nav() {
  const { route, openQuickAdd, openSettings } = usePlanner();
  return (
    <nav className="nav" aria-label="Main">
      <div className="nav__brand">
        <BrandMark />
        <span className="nav__label brand">
          {BRAND}
          <small>{TAGLINE}</small>
        </span>
      </div>
      <div className="nav__links">
        {LINKS.map((l) => (
          <a key={l.route} href={`#/${l.route}`} className="nav__link" aria-current={route === l.route ? 'page' : undefined}>
            <span className="nav__icon">
              <Icon name={l.route} />
            </span>
            <span className="nav__label">{l.label}</span>
          </a>
        ))}
      </div>
      <MiniClock />
      <div className="nav__foot">
        <button type="button" className="nav__link" onClick={openQuickAdd} title="Quick add (Ctrl K)">
          <span className="nav__icon">
            <Icon name="plus" />
          </span>
          <span className="nav__label">Quick add</span>
        </button>
        <button type="button" className="nav__link" onClick={openSettings} title="Settings">
          <span className="nav__icon">
            <Icon name="settings" />
          </span>
          <span className="nav__label">Settings</span>
        </button>
      </div>
    </nav>
  );
}
