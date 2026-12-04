import { getStoredToken } from "../utils/authStorage";

const RAW_BASE_URL = import.meta.env.VITE_API_URL || "/api";
const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

export class ApiError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
  }
}

interface ErrorPayload {
  message?: string;
}

const parseResponseBody = async (response: Response): Promise<unknown> => {
  try {
    const text = await response.text();
    if (!text) return null;
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

export const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  try {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const token = getStoredToken();
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await parseResponseBody(response);

    if (!response.ok) {
      const errorMessage =
        typeof data === "object" &&
        data !== null &&
        "message" in data &&
        typeof (data as ErrorPayload).message === "string"
          ? (data as ErrorPayload).message!
          : `Request failed with status ${response.status}`;

      throw new ApiError(errorMessage, response.status);
    }

    return data as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }
    const message =
      error instanceof Error
        ? error.message
        : "Network error. Please check your connection.";
    throw new ApiError(message, 0);
  }
};
