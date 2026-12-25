import { apiRequest } from "./apiClient";

export interface Note {
  _id: string;
  title: string;
  content: string;
  user: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalResults: number;
  totalPages: number;
}

export interface NotesListPayload {
  notes: Note[];
  pagination: PaginationMeta;
}

export interface CreateNotePayload {
  title: string;
  content: string;
}

export interface UpdateNotePayload {
  title?: string;
  content?: string;
}

interface ApiResponse<T> {
  status: string;
  results?: number;
  message?: string;
  data: T;
}

export const getNotes = async (
  page = 1,
  limit = 12,
  search = "",
  signal?: AbortSignal
): Promise<NotesListPayload> => {
  try {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    const trimmedSearch = search.trim();
    if (trimmedSearch) {
      query.set("search", trimmedSearch);
    }

    const response = await apiRequest<ApiResponse<NotesListPayload>>(
      `/notes?${query.toString()}`,
      {
        method: "GET",
        signal,
      }
    );

    return response.data;
  } catch (error: unknown) {
    throw error;
  }
};

export const createNote = async (payload: CreateNotePayload): Promise<Note> => {
  try {
    const response = await apiRequest<ApiResponse<{ note: Note }>>("/notes", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return response.data.note;
  } catch (error: unknown) {
    throw error;
  }
};

export const updateNote = async (
  noteId: string,
  payload: UpdateNotePayload
): Promise<Note> => {
  try {
    const response = await apiRequest<ApiResponse<{ note: Note }>>(
      `/notes/${encodeURIComponent(noteId)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );

    return response.data.note;
  } catch (error: unknown) {
    throw error;
  }
};

export const deleteNote = async (noteId: string): Promise<void> => {
  try {
    await apiRequest<ApiResponse<null>>(`/notes/${encodeURIComponent(noteId)}`, {
      method: "DELETE",
    });
  } catch (error: unknown) {
    throw error;
  }
};
