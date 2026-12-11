import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DeleteConfirmModal } from "../components/DeleteConfirmModal";
import { NoteCard } from "../components/NoteCard";
import { NoteModal } from "../components/NoteModal";
import { ApiError } from "../services/apiClient";
import { logout } from "../services/authService";
import {
  Note,
  PaginationMeta,
  createNote,
  deleteNote,
  getNotes,
  updateNote,
} from "../services/noteService";
import { clearAuthSession, getStoredUser } from "../utils/authStorage";
import { MAX_NOTES_PER_USER } from "../utils/noteHelpers";

const NOTES_PER_PAGE = 12;

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: NOTES_PER_PAGE,
  totalResults: 0,
  totalPages: 0,
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const user = getStoredUser();
  const shellRef = useRef<HTMLDivElement>(null);

  const [notes, setNotes] = useState<Note[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoadingNotes, setIsLoadingNotes] = useState<boolean>(true);
  const [notesError, setNotesError] = useState<string>("");
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);
  const [refreshTick, setRefreshTick] = useState<number>(0);

  const isAnyModalOpen = isModalOpen || deletingNote !== null;

  useLayoutEffect(() => {
    if (shellRef.current) {
      shellRef.current.inert = isAnyModalOpen;
    }
  }, [isAnyModalOpen]);

  const handleAuthRejection = useCallback(
    (error: unknown): boolean => {
      if (error instanceof ApiError && error.statusCode === 401) {
        clearAuthSession();
        navigate("/login", {
          replace: true,
          state: { logoutError: "Your session has expired. Please sign in again." },
        });
        return true;
      }
      return false;
    },
    [navigate]
  );

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const loadNotes = async (): Promise<void> => {
      setIsLoadingNotes(true);
      setNotesError("");

      try {
        const result = await getNotes(currentPage, NOTES_PER_PAGE, controller.signal);
        if (!isMounted || controller.signal.aborted) {
          return;
        }

        const lastValidPage = Math.max(1, result.pagination.totalPages);
        if (currentPage > lastValidPage) {
          setCurrentPage(lastValidPage);
          return;
        }

        setNotes(result.notes);
        setPagination(result.pagination);
      } catch (error: unknown) {
        if (controller.signal.aborted || !isMounted) {
          return;
        }
        if (handleAuthRejection(error)) {
          return;
        }
        setNotesError(
          error instanceof Error
            ? error.message
            : "Failed to load notes. Please try again."
        );
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoadingNotes(false);
        }
      }
    };

    void loadNotes();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [currentPage, refreshTick, handleAuthRejection]);

  const handleLogout = async (): Promise<void> => {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.statusCode === 401) {
        navigate("/login", { replace: true });
        return;
      }

      const logoutError =
        err instanceof Error
          ? err.message
          : "Signed out locally, but the server logout request failed.";
      navigate("/login", { replace: true, state: { logoutError } });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleOpenCreateModal = (): void => {
    setEditingNote(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (note: Note): void => {
    setEditingNote(note);
    setIsModalOpen(true);
  };

  const handleCloseModal = (): void => {
    setIsModalOpen(false);
    setEditingNote(null);
  };

  const handleSaveNote = async (
    payload: { title: string; content: string },
    existingNoteId?: string
  ): Promise<void> => {
    try {
      if (existingNoteId) {
        await updateNote(existingNoteId, payload);
        setIsModalOpen(false);
        setEditingNote(null);
        setRefreshTick((prev) => prev + 1);
      } else {
        await createNote(payload);
        setIsModalOpen(false);
        setEditingNote(null);
        if (currentPage !== 1) {
          setCurrentPage(1);
        } else {
          setRefreshTick((prev) => prev + 1);
        }
      }
    } catch (error: unknown) {
      if (handleAuthRejection(error)) {
        return;
      }
      throw error;
    }
  };

  const handleConfirmDelete = async (noteId: string): Promise<void> => {
    try {
      await deleteNote(noteId);
      setDeletingNote(null);

      if (notes.length === 1 && currentPage > 1) {
        setCurrentPage((prev) => prev - 1);
      } else {
        setRefreshTick((prev) => prev + 1);
      }
    } catch (error: unknown) {
      if (handleAuthRejection(error)) {
        return;
      }
      throw error;
    }
  };

  const isQuotaReached = pagination.totalResults >= MAX_NOTES_PER_USER;

  return (
    <>
      <div
        ref={shellRef}
        className="dashboard-shell"
        aria-hidden={isAnyModalOpen || undefined}
      >
        <header className="dashboard-header">
          <div className="dashboard-brand">
            <span className="auth-brand-dot" aria-hidden="true" />
            <h1>Notes Workspace</h1>
          </div>
          <div className="dashboard-user-bar">
            {user && (
              <span className="dashboard-user-email">
                {user.name} ({user.email})
              </span>
            )}
            <Link className="header-nav-link" to="/profile">
              Profile
            </Link>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? "Signing out..." : "Logout"}
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          <section className="dashboard-toolbar">
            <div>
              <h2 className="dashboard-heading">Your Notes</h2>
              <p className="dashboard-subheading">
                {pagination.totalResults} of {MAX_NOTES_PER_USER} notes used
              </p>
            </div>
            <button
              type="button"
              className="btn-primary dashboard-create-btn"
              onClick={handleOpenCreateModal}
              disabled={isQuotaReached || isLoadingNotes}
              title={
                isQuotaReached
                  ? `Maximum limit of ${MAX_NOTES_PER_USER} notes reached`
                  : undefined
              }
            >
              {isQuotaReached ? "Note Limit Reached" : "+ New Note"}
            </button>
          </section>

          {isLoadingNotes && (
            <div className="dashboard-status-card" aria-live="polite">
              Loading your notes...
            </div>
          )}

          {!isLoadingNotes && notesError && (
            <div className="dashboard-status-card" role="alert">
              <p className="status-error-text">{notesError}</p>
              <button
                type="button"
                className="btn-primary dashboard-retry-btn"
                onClick={() => setRefreshTick((prev) => prev + 1)}
              >
                Retry
              </button>
            </div>
          )}

          {!isLoadingNotes && !notesError && notes.length === 0 && (
            <div className="empty-state">
              <h3>No notes yet</h3>
              <p>Create your first rich-text note to get started.</p>
              <button
                type="button"
                className="btn-primary dashboard-retry-btn"
                onClick={handleOpenCreateModal}
              >
                Create First Note
              </button>
            </div>
          )}

          {!isLoadingNotes && !notesError && notes.length > 0 && (
            <>
              <div className="notes-grid">
                {notes.map((note) => (
                  <NoteCard
                    key={note._id}
                    note={note}
                    onEdit={handleOpenEditModal}
                    onDelete={(target) => setDeletingNote(target)}
                  />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <nav className="pagination-bar" aria-label="Notes pagination">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    disabled={currentPage <= 1}
                  >
                    Previous
                  </button>
                  <span className="pagination-info">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(pagination.totalPages, prev + 1)
                      )
                    }
                    disabled={currentPage >= pagination.totalPages}
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </main>
      </div>

      {isModalOpen && (
        <NoteModal
          key={editingNote?._id ?? "new-note"}
          note={editingNote}
          onClose={handleCloseModal}
          onSave={handleSaveNote}
        />
      )}

      {deletingNote && (
        <DeleteConfirmModal
          note={deletingNote}
          onClose={() => setDeletingNote(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </>
  );
};
