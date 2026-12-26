import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select, textarea, a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Dialog; a sheet on phones. Escape or a press outside closes it, Tab stays inside, and focus
 * goes back to where it was. Mark the control to focus first with `data-autofocus`.
 */
export default function Dialog({ title, text, width, onClose, actions, children, role = 'dialog' }) {
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const titleId = useId();

  useEffect(() => {
    const before = document.activeElement;
    const el = panel.current;
    (el.querySelector('[data-autofocus]') ?? el.querySelector(FOCUSABLE) ?? el).focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
      }
      if (e.key !== 'Tab') return;
      const all = [...el.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (document.activeElement === edge || !el.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (before?.isConnected) before.focus?.();
    };
  }, []);

  return createPortal(
    <div className="ui-dialog" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panel}
        className="ui-dialog__panel"
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={width ? { '--dialog-width': `${width}px` } : undefined}
      >
        <h2 id={titleId} className="ui-dialog__title">
          {title}
        </h2>
        {text && <p className="ui-dialog__text">{text}</p>}
        {children}
        {actions && <footer className="ui-dialog__actions">{actions}</footer>}
      </div>
    </div>,
    document.body
  );
}
