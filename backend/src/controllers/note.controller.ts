import { Request, Response, NextFunction } from "express";
import {
  createNote,
  getNotes,
  getNoteById,
  updateNote,
  deleteNote,
} from "../services/note.service";
import { AppError } from "../middlewares/errorHandler";

const getParamId = (req: Request): string => {
  const { id } = req.params;
  const noteId = Array.isArray(id) ? id[0] : id;
  if (!noteId) {
    throw new AppError("Note ID is required", 400);
  }
  return noteId;
};

export const create = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const note = await createNote(req.user.id, req.body);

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

    const notes = await getNotes(req.user.id);

    res.status(200).json({
      status: "success",
      results: notes.length,
      data: { notes },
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
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const id = getParamId(req);
    const note = await updateNote(id, req.user.id, req.body);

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
