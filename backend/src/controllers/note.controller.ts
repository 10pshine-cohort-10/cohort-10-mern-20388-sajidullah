import { Request, Response, NextFunction } from "express";
import {
  createNote,
  getNotes,
  getNoteById,
  updateNote,
  deleteNote,
  CreateNoteDTO,
  UpdateNoteDTO,
} from "../services/note.service";
import { parseNotePagination } from "../services/note-policy";
import { AppError } from "../middlewares/errorHandler";

type NoteBodyRequest = Request<Record<string, string>, unknown, unknown>;

const isPlainObject = (body: unknown): body is Record<string, unknown> => {
  return typeof body === "object" && body !== null && !Array.isArray(body);
};

const getParamId = (req: Request): string => {
  const { id } = req.params;
  const noteId = Array.isArray(id) ? id[0] : id;
  if (!noteId) {
    throw new AppError("Note ID is required", 400);
  }
  return noteId;
};

const parseCreatePayload = (body: unknown): CreateNoteDTO => {
  if (!isPlainObject(body)) {
    throw new AppError("Invalid request body", 400);
  }

  const { title, content } = body;

  if (typeof title !== "string" || !title.trim()) {
    throw new AppError(
      title !== undefined && typeof title !== "string"
        ? "Note title must be a string"
        : "Note title is required",
      400
    );
  }

  if (content !== undefined && typeof content !== "string") {
    throw new AppError("Note content must be a string", 400);
  }

  return { title, content };
};

const parseUpdatePayload = (body: unknown): UpdateNoteDTO => {
  if (!isPlainObject(body)) {
    throw new AppError("Invalid request body", 400);
  }

  const { title, content } = body;

  if (title !== undefined && typeof title !== "string") {
    throw new AppError("Note title must be a string", 400);
  }

  if (content !== undefined && typeof content !== "string") {
    throw new AppError("Note content must be a string", 400);
  }

  return { title, content };
};

export const create = async (
  req: NoteBodyRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const dto = parseCreatePayload(req.body);
    const note = await createNote(req.user.id, dto);

    res.status(201).json({
      status: "success",
      data: { note },
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const getAll = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const pagination = parseNotePagination(req.query.page, req.query.limit);
    const rawSearch = req.query.search;
    if (rawSearch !== undefined && typeof rawSearch !== "string") {
      throw new AppError("search must be a string", 400);
    }

    const search = typeof rawSearch === "string" ? rawSearch.trim() : undefined;
    const { notes, total } = await getNotes(req.user.id, pagination, search);

    res.status(200).json({
      status: "success",
      results: notes.length,
      data: {
        notes,
        pagination: {
          page: pagination.page,
          limit: pagination.limit,
          totalResults: total,
          totalPages: Math.ceil(total / pagination.limit),
        },
      },
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const getOne = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const id = getParamId(req);
    const note = await getNoteById(id, req.user.id);

    res.status(200).json({
      status: "success",
      data: { note },
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const update = async (
  req: NoteBodyRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const id = getParamId(req);
    const dto = parseUpdatePayload(req.body);
    const note = await updateNote(id, req.user.id, dto);

    res.status(200).json({
      status: "success",
      data: { note },
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const remove = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const id = getParamId(req);
    await deleteNote(id, req.user.id);

    res.status(200).json({
      status: "success",
      message: "Note deleted successfully",
    });
  } catch (error: unknown) {
    next(error);
  }
};
