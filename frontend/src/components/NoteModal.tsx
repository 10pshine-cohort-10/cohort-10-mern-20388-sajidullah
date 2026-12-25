import { ChangeEvent, FormEvent, MouseEvent, useEffect, useRef, useState } from "react";
import { Note } from "../services/noteService";
import {
  MAX_NOTE_TITLE_LENGTH,
  isNoteContentEmpty,
  validateNoteTitle,
} from "../utils/noteHelpers";
import { useModalFocus } from "../utils/useModalFocus";
import { FormInput } from "./FormInput";
import { RichTextEditor } from "./RichTextEditor";

export interface NoteModalProps {
  note: Note | null;
  onClose: () => void;
  onSave: (
    payload: { title: string; content: string },
    existingNoteId?: string
  ) => Promise<void>;
}

export const NoteModal = ({ note, onClose, onSave }: NoteModalProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState<string>(note?.title ?? "");
  const [content, setContent] = useState<string>(note?.content ?? "");
  const [titleError, setTitleError] = useState<string>("");
  const [serverError, setServerError] = useState<string>("");
  const [showEmptyDescPopup, setShowEmptyDescPopup] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const isEditing = note !== null;

  useModalFocus(dialogRef);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && !isSaving) {
        if (showEmptyDescPopup) {
          setShowEmptyDescPopup(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSaving, showEmptyDescPopup, onClose]);

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setTitle(event.target.value);
    setServerError("");
    if (titleError) {
      setTitleError("");
    }
  };

  const handleContentChange = (html: string): void => {
    setContent(html);
    if (showEmptyDescPopup && !isNoteContentEmpty(html)) {
      setShowEmptyDescPopup(false);
    }
    if (serverError) {
      setServerError("");
    }
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget && !isSaving && !showEmptyDescPopup) {
      onClose();
    }
  };

  const executeSave = async (): Promise<void> => {
    setShowEmptyDescPopup(false);
    setIsSaving(true);

    try {
      await onSave(
        {
          title: title.trim(),
          content,
        },
        note?._id
      );
    } catch (error: unknown) {
      setServerError(
        error instanceof Error
          ? error.message
          : "Unable to save note. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setServerError("");

    const validationError = validateNoteTitle(title);
    if (validationError) {
      setTitleError(validationError);
      return;
    }

    setTitleError("");

    if (isNoteContentEmpty(content)) {
      setShowEmptyDescPopup(true);
      return;
    }

    await executeSave();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="modal-dialog modal-dialog--wide"
      >
        <div className="modal-header">
          <h2 id="note-modal-title" className="modal-title">
            {isEditing ? "Edit Note" : "New Note"}
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        {serverError && (
          <div className="alert-banner" role="alert">
            {serverError}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <FormInput
            id="note-title"
            label={`Title (max ${MAX_NOTE_TITLE_LENGTH} chars)`}
            type="text"
            value={title}
            onChange={handleTitleChange}
            placeholder="Enter note title..."
            error={titleError}
            disabled={isSaving}
            required
          />

          <div className="form-field">
            <span className="form-label">Content</span>
            <RichTextEditor
              content={content}
              onChange={handleContentChange}
              disabled={isSaving}
            />
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary modal-submit-btn"
              disabled={isSaving}
            >
              {isSaving
                ? isEditing
                  ? "Saving..."
                  : "Creating..."
                : isEditing
                  ? "Save Changes"
                  : "Create Note"}
            </button>
          </div>
        </form>

        {showEmptyDescPopup && (
          <div
            className="modal-suboverlay"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="empty-desc-title"
          >
            <div className="modal-subdialog">
              <h3 id="empty-desc-title" className="modal-subdialog-title">
                Save without description?
              </h3>
              <p className="modal-subdialog-text">
                This note currently has no description. Do you want to save it
                anyway?
              </p>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowEmptyDescPopup(false)}
                  disabled={isSaving}
                >
                  Add Description
                </button>
                <button
                  type="button"
                  className="btn-primary modal-submit-btn"
                  onClick={() => void executeSave()}
                  disabled={isSaving}
                >
                  Save Anyway
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
