import { useEffect, useRef } from 'react';

/** Small modal confirm. Cancel is focused by default; Esc or backdrop click cancels. */
export default function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onCancel }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">
        <div className="dialog-body">
          <h2 id="dlg-title">{title}</h2>
          {children}
        </div>
        <footer className="dialog-actions">
          <button ref={cancelRef} className="btn" onClick={onCancel}>
            Cancel <kbd>Esc</kbd>
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </footer>
      </div>
    </div>
  );
}
