import Icon from '../../ui/Icon.jsx';
import './overlays.scss';

/** "Mission complete, coffee earned" toast with a steaming cup. */
export default function CoffeeToast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div className="coffee-toast" role="status" key={toast.id}>
      <svg className="coffee-toast__cup" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M22 22 q-4 -5 0 -10 q4 -5 0 -10" className="cup-steam" />
        <path d="M32 22 q-4 -5 0 -10 q4 -5 0 -10" className="cup-steam cup-steam-2" />
        <path d="M42 22 q-4 -5 0 -10 q4 -5 0 -10" className="cup-steam cup-steam-3" />
        <path d="M50 32 h3 a7 7 0 0 1 0 14 h-3" className="cup-handle" />
        <path d="M12 28 h40 v16 a12 12 0 0 1 -12 12 h-16 a12 12 0 0 1 -12 -12 z" className="cup-body" />
        <ellipse cx="32" cy="29" rx="18" ry="3" className="cup-coffee" />
        <path d="M8 60 h48" className="cup-saucer" />
      </svg>
      <div className="u-grow">
        <strong className="u-text-lg u-serif">{toast.title}</strong>
        <p className="u-text-sm u-soft">{toast.body}</p>
      </div>
      <button type="button" className="ui-btn ui-btn--quiet ui-btn--icon ui-btn--sm" onClick={onClose} aria-label="Dismiss">
        <Icon name="close" />
      </button>
    </div>
  );
}
