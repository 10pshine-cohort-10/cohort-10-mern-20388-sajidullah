import mongoose from "mongoose";
import sanitizeHtml from "sanitize-html";
import { Note, INote } from "../models/note.model";
import { AppError } from "../middlewares/errorHandler";
import {
  assertNoteQuotaAvailable,
  findAvailableNoteSlot,
  isQuotaSlotDuplicate,
  MAX_NOTES_PER_USER,
  NotePagination,
} from "./note-policy";

export interface CreateNoteDTO {
  title: string;
  content?: string;
}

export interface UpdateNoteDTO {
  title?: string;
  content?: string;
}

const sanitizeRichText = (dirtyHtml: string): string => {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "b", "i", "strong", "em", "strike", "code", "pre",
      "ul", "ol", "li", "blockquote", "hr", "br", "a"
    ],
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto"],
  });
};

export const createNote = async (
  userId: string,
  dto: CreateNoteDTO
): Promise<INote> => {
  try {
    if (dto.title !== undefined && typeof dto.title !== "string") {
      throw new AppError("Note title must be a string", 400);
    }

    if (dto.content !== undefined && typeof dto.content !== "string") {
      throw new AppError("Note content must be a string", 400);
    }

    const title = dto.title?.trim();
    if (!title) {
      throw new AppError("Note title is required", 400);
    }

    const sanitizedContent = dto.content ? sanitizeRichText(dto.content) : "";

    for (let attempt = 0; attempt < MAX_NOTES_PER_USER; attempt += 1) {
      const notesWithSlots = await Note.find({
        user: userId,
        quotaSlot: { $exists: true },
      })
        .select({ quotaSlot: 1 })
        .read("primary")
        .lean();
      const currentNotes = await Note.countDocuments({ user: userId }).read(
        "primary"
      );
      assertNoteQuotaAvailable(currentNotes);

      const quotaSlot = findAvailableNoteSlot(
        currentNotes,
        notesWithSlots.flatMap((note) =>
          typeof note.quotaSlot === "number" ? [note.quotaSlot] : []
        )
      );
      if (quotaSlot === undefined) {
        continue;
      }

      try {
        return await Note.create({
          title,
          content: sanitizedContent,
          user: new mongoose.Types.ObjectId(userId),
          quotaSlot,
        });
      } catch (error: unknown) {
        if (isQuotaSlotDuplicate(error)) {
          continue;
        }
        throw error;
      }
    }

    const currentNotes = await Note.countDocuments({ user: userId }).read(
      "primary"
    );
    assertNoteQuotaAvailable(currentNotes);
    throw new AppError("Could not allocate a note quota slot", 503);
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as { name: string }).name === "ValidationError"
    ) {
      const message = error instanceof Error ? error.message : "Validation error";
      throw new AppError(message, 400);
    }
    throw error;
  }
};

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getNotes = async (
  userId: string,
  pagination: NotePagination,
  search?: string
): Promise<{ notes: INote[]; total: number }> => {
  try {
    const filter: { user: string; title?: { $regex: string; $options: string } } = {
      user: userId,
    };

    if (search) {
      filter.title = {
        $regex: escapeRegExp(search),
        $options: "i",
      };
    }

    const [notes, total] = await Promise.all([
      Note.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      Note.countDocuments(filter),
    ]);
    return { notes, total };
  } catch (error: unknown) {
    throw error;
  }
};

export const getNoteById = async (
  noteId: string,
  userId: string
): Promise<INote> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(noteId)) {
      throw new AppError("Note not found", 404);
    }

    const note = await Note.findOne({ _id: noteId, user: userId });
    if (!note) {
      throw new AppError("Note not found", 404);
    }

    return note;
  } catch (error: unknown) {
    throw error;
  }
};

export const updateNote = async (
  noteId: string,
  userId: string,
  dto: UpdateNoteDTO
): Promise<INote> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(noteId)) {
      throw new AppError("Note not found", 404);
    }

    const updates: Partial<{ title: string; content: string }> = {};

    if (dto.title !== undefined) {
      if (typeof dto.title !== "string") {
        throw new AppError("Note title must be a string", 400);
      }
      const trimmedTitle = dto.title.trim();
      if (!trimmedTitle) {
        throw new AppError("Note title cannot be empty", 400);
      }
      updates.title = trimmedTitle;
    }

    if (dto.content !== undefined) {
      if (typeof dto.content !== "string") {
        throw new AppError("Note content must be a string", 400);
      }
      updates.content = sanitizeRichText(dto.content);
    }

    const updatedNote = await Note.findOneAndUpdate(
      { _id: noteId, user: userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedNote) {
      throw new AppError("Note not found", 404);
    }

    return updatedNote;
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as { name: string }).name === "ValidationError"
    ) {
      const message = error instanceof Error ? error.message : "Validation error";
      throw new AppError(message, 400);
    }
    throw error;
  }
};

export const deleteNote = async (
  noteId: string,
  userId: string
): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(noteId)) {
      throw new AppError("Note not found", 404);
    }

    const deleted = await Note.findOneAndDelete({ _id: noteId, user: userId });
    if (!deleted) {
      throw new AppError("Note not found", 404);
    }
  } catch (error: unknown) {
    throw error;
  }
};
