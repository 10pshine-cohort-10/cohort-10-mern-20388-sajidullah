import { Note } from "../services/noteService";
import { extractNotePreview, formatNoteDate } from "../utils/noteHelpers";

export interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
}

export const NoteCard = ({ note, onEdit, onDelete }: NoteCardProps) => {
  const preview = extractNotePreview(note.content);
  const formattedDate = formatNoteDate(note.updatedAt || note.createdAt);

  return (
    <article className="note-card">
      <div className="note-card-body">
        <h3 className="note-card-title">{note.title}</h3>
        <p className={`note-card-preview${preview ? "" : " note-card-preview--empty"}`}>
          {preview || "No additional content"}
        </p>
      </div>
      <footer className="note-card-footer">
        <span className="note-card-date">{formattedDate}</span>
        <div className="note-card-actions">
          <button
            type="button"
            className="btn-card"
            onClick={() => onEdit(note)}
            aria-label={`Edit note ${note.title}`}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn-card btn-card--danger"
            onClick={() => onDelete(note)}
            aria-label={`Delete note ${note.title}`}
          >
            Delete
          </button>
        </div>
      </footer>
    </article>
  );
};
