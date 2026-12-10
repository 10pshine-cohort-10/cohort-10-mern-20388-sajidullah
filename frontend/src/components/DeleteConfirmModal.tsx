import { MouseEvent, useEffect, useRef, useState } from "react";
import { Note } from "../services/noteService";
import { useModalFocus } from "../utils/useModalFocus";

export interface DeleteConfirmModalProps {
  note: Note;
  onClose: () => void;
  onConfirm: (noteId: string) => Promise<void>;
}

export const DeleteConfirmModal = ({
  note,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  useModalFocus(dialogRef);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && !isDeleting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDeleting, onClose]);

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget && !isDeleting) {
      onClose();
    }
  };

  const handleConfirm = async (): Promise<void> => {
    setError("");
    setIsDeleting(true);

    try {
      await onConfirm(note._id);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete note. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div ref={dialogRef} tabIndex={-1} className="modal-dialog">
        <div className="modal-header">
          <h2 id="delete-modal-title" className="modal-title">
            Delete Note
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="alert-banner" role="alert">
            {error}
          </div>
        )}

        <p className="delete-modal-text">
          Are you sure you want to delete <strong>{note.title}</strong>? This
          action cannot be undone.
        </p>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary modal-submit-btn"
            onClick={handleConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};
