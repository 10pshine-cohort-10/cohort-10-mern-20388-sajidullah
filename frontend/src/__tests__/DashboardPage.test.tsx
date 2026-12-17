import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { NoteModal } from "../components/NoteModal";
import { DashboardPage } from "../pages/DashboardPage";
import { deleteNote, getNotes } from "../services/noteService";

jest.mock("../services/apiClient", () => ({
  ApiError: class ApiError extends Error {
    public readonly statusCode: number;
    constructor(message: string, statusCode: number) {
      super(message);
      this.name = "ApiError";
      this.statusCode = statusCode;
    }
  },
  apiRequest: jest.fn(),
}));

jest.mock("../services/noteService", () => ({
  getNotes: jest.fn(),
  createNote: jest.fn(),
  updateNote: jest.fn(),
  deleteNote: jest.fn(),
}));

jest.mock("../services/authService", () => ({
  logout: jest.fn(),
}));

const mockedGetNotes = getNotes as jest.MockedFunction<typeof getNotes>;
const mockedDeleteNote = deleteNote as jest.MockedFunction<typeof deleteNote>;

describe("DashboardPage", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it("renders empty state when user has no notes", async () => {
    mockedGetNotes.mockResolvedValueOnce({
      notes: [],
      pagination: { page: 1, limit: 12, totalResults: 0, totalPages: 0 },
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(screen.getByText("Loading your notes...")).toBeInTheDocument();
    expect(await screen.findByText("No notes yet")).toBeInTheDocument();
  });

  it("renders notes with sanitized previews and handles delete confirmation", async () => {
    const user = userEvent.setup();

    mockedGetNotes
      .mockResolvedValueOnce({
        notes: [
          {
            _id: "note-1",
            title: "Meeting Notes",
            content: "<p>First line</p><p>Second line</p>",
            user: "user-1",
            createdAt: "2026-12-10T10:00:00.000Z",
            updatedAt: "2026-12-10T10:00:00.000Z",
          },
        ],
        pagination: { page: 1, limit: 12, totalResults: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        notes: [],
        pagination: { page: 1, limit: 12, totalResults: 0, totalPages: 0 },
      });

    mockedDeleteNote.mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Meeting Notes")).toBeInTheDocument();
    expect(screen.getByText("First line Second line")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Delete note Meeting Notes" })
    );

    expect(
      screen.getByRole("dialog", { name: "Delete Note" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(mockedDeleteNote).toHaveBeenCalledWith("note-1");
      expect(screen.getByText("No notes yet")).toBeInTheDocument();
    });
  });

  it("displays an error state with retry action when loading fails", async () => {
    const user = userEvent.setup();
    mockedGetNotes
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({
        notes: [],
        pagination: { page: 1, limit: 12, totalResults: 0, totalPages: 0 },
      });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("Network error")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("No notes yet")).toBeInTheDocument();
  });

  it("filters notes by title using the search input", async () => {
    const user = userEvent.setup();
    mockedGetNotes
      .mockResolvedValueOnce({
        notes: [],
        pagination: { page: 1, limit: 12, totalResults: 0, totalPages: 0 },
      })
      .mockResolvedValueOnce({
        notes: [],
        pagination: { page: 1, limit: 12, totalResults: 0, totalPages: 0 },
      });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText("No notes yet")).toBeInTheDocument();

    const searchInput = screen.getByLabelText("Search notes by title");
    await user.type(searchInput, "sprint");

    await waitFor(() => {
      expect(mockedGetNotes).toHaveBeenLastCalledWith(
        1,
        12,
        "sprint",
        expect.any(AbortSignal)
      );
    });
  });

  it("blocks empty title in NoteModal and shows empty-description popup only on submit", async () => {
    const user = userEvent.setup();
    const handleSave = jest.fn().mockResolvedValue(undefined);
    const handleClose = jest.fn();

    render(
      <NoteModal note={null} onClose={handleClose} onSave={handleSave} />
    );

    expect(
      screen.queryByText(/Save without description\?/i)
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create Note" }));
    expect(screen.getByText("Note title is required")).toBeInTheDocument();
    expect(handleSave).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Title/i), "Title Only Note");
    await user.click(screen.getByRole("button", { name: "Create Note" }));

    expect(
      screen.getByRole("alertdialog", { name: /Save without description\?/i })
    ).toBeInTheDocument();
    expect(handleSave).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Save Anyway" }));

    await waitFor(() => {
      expect(handleSave).toHaveBeenCalledWith(
        { title: "Title Only Note", content: "" },
        undefined
      );
    });
  });
});
