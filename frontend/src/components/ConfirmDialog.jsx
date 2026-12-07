import { useEffect, useId, useRef } from 'react';
import './ConfirmDialog.css';

// Confirm dialog (modal) from the base components (B-03), first used for deleting recipes (C-19).
// Built on the browser's <dialog>: it keeps the focus inside, closes on Escape and dims the page.
// Usage:
//   <ConfirmDialog open={open} title="Delete recipe?" confirmLabel="Delete" danger
//     busy={deleting} error={error} onConfirm={remove} onCancel={() => setOpen(false)}>
//     This can't be undone.
//   </ConfirmDialog>
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Confirm',
  busyLabel = 'Please wait…',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false, // while true the dialog can't be closed and the buttons are disabled
  error = null,
  onConfirm,
  onCancel,
}) {
  const dialog = useRef(null);
  const cancelButton = useRef(null);
  const titleId = useId();
  const textId = useId();

  // Open and close the native dialog. Cancel gets the focus, so Enter never confirms by accident.
  useEffect(() => {
    const element = dialog.current;
    if (open && !element.open) {
      element.showModal();
      cancelButton.current.focus();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  const cancel = () => {
    if (!busy) onCancel();
  };

  return (
    <dialog
      ref={dialog}
      className="confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={textId}
      // Escape: the browser would close the dialog by itself, the parent decides instead
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      // A click on the dimmed area outside the box lands on the dialog element itself
      onClick={(event) => {
        if (event.target === dialog.current) cancel();
      }}
    >
      <div className="confirm-dialog-box">
        <h2 id={titleId}>{title}</h2>
        <div id={textId} className="confirm-dialog-text">
          {children}
        </div>
        {error && (
          <p className="confirm-dialog-error" role="alert">
            {error}
          </p>
        )}
        <div className="confirm-dialog-actions">
          <button
            ref={cancelButton}
            type="button"
            className="confirm-dialog-button"
            onClick={cancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`confirm-dialog-button ${danger ? 'is-danger' : 'is-primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
