import mongoose from "mongoose";
import sanitizeHtml from "sanitize-html";
import { Note, INote } from "../models/note.model";
import { User } from "../models/user.model";
import { AppError } from "../middlewares/errorHandler";
import {
  assertNoteQuotaAvailable,
  MAX_NOTES_PER_USER,
  NotePagination,
} from "./note-policy";
import { logger } from "../config/logger";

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

const ensureNoteCount = async (userId: string): Promise<void> => {
  const hasCount = await User.exists({
    _id: userId,
    noteCount: { $exists: true },
  });
  if (hasCount) {
    return;
  }

  const count = await Note.countDocuments({ user: userId });
  await User.updateOne(
    { _id: userId, noteCount: { $exists: false } },
    { $set: { noteCount: count } }
  );
};

const reconcileNoteCount = async (userId: string): Promise<number> => {
  const actualCount = await Note.countDocuments({ user: userId });
  await User.updateOne({ _id: userId }, { $set: { noteCount: actualCount } });
  return actualCount;
};

const reserveNoteSlot = async (userId: string): Promise<void> => {
  await ensureNoteCount(userId);

  let updatedUser = await User.findOneAndUpdate(
    { _id: userId, noteCount: { $lt: MAX_NOTES_PER_USER } },
    { $inc: { noteCount: 1 } },
    { new: true }
  );
  if (!updatedUser) {
    if (!(await User.exists({ _id: userId }))) {
      throw new AppError("User not found", 404);
    }

    const actualCount = await reconcileNoteCount(userId);
    assertNoteQuotaAvailable(actualCount);
    updatedUser = await User.findOneAndUpdate(
      { _id: userId, noteCount: { $lt: MAX_NOTES_PER_USER } },
      { $inc: { noteCount: 1 } },
      { new: true }
    );
    if (!updatedUser) {
      assertNoteQuotaAvailable(MAX_NOTES_PER_USER);
    }
  }
};

const releaseNoteSlot = async (userId: string): Promise<void> => {
  const result = await User.updateOne(
    { _id: userId, noteCount: { $gt: 0 } },
    { $inc: { noteCount: -1 } }
  );
  if (result.modifiedCount !== 1) {
    throw new Error("Note quota counter could not be decremented");
  }
};

const recoverNoteCount = async (
  userId: string,
  operation: string
): Promise<void> => {
  try {
    await reconcileNoteCount(userId);
  } catch (error: unknown) {
    logger.error(
      { err: error, userId, operation },
      "Failed to reconcile note count"
    );
    throw error;
  }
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

    await reserveNoteSlot(userId);

    let note: INote;
    try {
      note = await Note.create({
        title,
        content: sanitizedContent,
        user: new mongoose.Types.ObjectId(userId),
      });
    } catch (error: unknown) {
      try {
        await releaseNoteSlot(userId);
      } catch (releaseError: unknown) {
        logger.error(
          { err: releaseError, userId },
          "Failed to release note quota reservation"
        );
        try {
          await recoverNoteCount(userId, "failed note creation");
        } catch {
          // Preserve the original note creation error after logging both failures.
        }
      }
      throw error;
    }

    return note;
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

export const getNotes = async (
  userId: string,
  pagination: NotePagination
): Promise<{ notes: INote[]; total: number }> => {
  try {
    const filter = { user: userId };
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

    const noteExists = await Note.exists({ _id: noteId, user: userId });
    if (!noteExists) {
      await recoverNoteCount(userId, "delete retry for missing note");
      throw new AppError("Note not found", 404);
    }

    await ensureNoteCount(userId);
    const deleted = await Note.findOneAndDelete({ _id: noteId, user: userId });
    if (!deleted) {
      throw new AppError("Note not found", 404);
    }
    try {
      await releaseNoteSlot(userId);
    } catch (releaseError: unknown) {
      logger.error(
        { err: releaseError, userId },
        "Failed to release note quota after deletion"
      );
      await recoverNoteCount(userId, "failed note deletion");
    }
  } catch (error: unknown) {
    throw error;
  }
};
