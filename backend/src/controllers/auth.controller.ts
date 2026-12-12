import { Request, Response, NextFunction } from "express";
import {
  registerUser,
  loginUser,
  getCurrentUser,
  updateUserPassword,
} from "../services/auth.service";
import { revokeToken } from "../services/token-revocation.service";
import { AppError } from "../middlewares/errorHandler";

type AuthRequest = Request<Record<string, string>, unknown, unknown>;

const isPlainObject = (body: unknown): body is Record<string, unknown> => {
  return typeof body === "object" && body !== null && !Array.isArray(body);
};

export const signup = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!isPlainObject(req.body)) {
      throw new AppError("Invalid request body", 400);
    }

    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      throw new AppError("Name, email, and password are required", 400);
    }

    const result = await registerUser(name, email, password);

    res.status(201).json({
      status: "success",
      message: "Account created successfully",
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const login = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!isPlainObject(req.body)) {
      throw new AppError("Invalid request body", 400);
    }

    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      throw new AppError("Email and password are required", 400);
    }

    const result = await loginUser(email, password);

    res.status(200).json({
      status: "success",
      message: "Logged in successfully",
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : undefined;
    if (!token) {
      throw new AppError("Authentication token is missing", 401);
    }

    await revokeToken(token, req.user?.exp);

    res.status(200).json({
      status: "success",
      message: "Logged out successfully",
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    const user = await getCurrentUser(req.user.id);

    res.status(200).json({
      status: "success",
      data: { user },
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const updatePassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?.id) {
      throw new AppError("Authentication required", 401);
    }

    if (!isPlainObject(req.body)) {
      throw new AppError("Invalid request body", 400);
    }

    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword ||
      !newPassword
    ) {
      throw new AppError("Current password and new password are required", 400);
    }

    await updateUserPassword(req.user.id, currentPassword, newPassword);

    res.status(200).json({
      status: "success",
      message: "Password updated successfully",
    });
  } catch (error: unknown) {
    next(error);
  }
};
