import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { Student } from '../types';

interface DeleteConfirmModalProps {
  student: Student | null;
  onCancel: () => void;
  onConfirm: (student: Student) => Promise<void>;
}

export function DeleteConfirmModal({
  student,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [deleting, setDeleting] = useState(false);

  const isOpen = Boolean(student);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!isOpen && dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleNativeClose = () => {
      dialog.returnValue = '';
      onCancel();
    };
    dialog.addEventListener('close', handleNativeClose);
    return () => dialog.removeEventListener('close', handleNativeClose);
  }, [onCancel]);

  async function handleConfirm() {
    if (!student) return;
    setDeleting(true);
    try {
      await onConfirm(student);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog app-dialog-sm"
      aria-labelledby={headingId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="confirm-body">
        <div className="confirm-icon" aria-hidden="true">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h1 id={headingId} className="dialog-title">
            Delete student record?
          </h1>
          <p className="confirm-text">
            Are you sure you want to remove{' '}
            <strong>{student?.fullName}</strong> ({student?.studentCode})? This
            action cannot be undone.
          </p>
        </div>
      </div>

      <div className="dialog-actions">
        <button
          type="button"
          className="btn btn-secondary"
          autoFocus
          onClick={onCancel}
          disabled={deleting}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={handleConfirm}
          disabled={deleting}
        >
          {deleting ? 'Deleting…' : 'Delete student'}
        </button>
      </div>
    </dialog>
  );
}
