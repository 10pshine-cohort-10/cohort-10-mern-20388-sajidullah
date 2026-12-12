import { apiRequest } from "./apiClient";
import {
  StoredUser,
  clearAuthSession,
  getStoredToken,
  saveAuthSession,
} from "../utils/authStorage";

export interface AuthUser extends StoredUser {
  createdAt?: string;
}

export interface AuthPayload {
  user: AuthUser;
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export interface UpdatePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

interface ApiResponse<T> {
  status: string;
  message?: string;
  data: T;
}

export const signup = async (payload: SignupRequest): Promise<AuthPayload> => {
  try {
    const response = await apiRequest<ApiResponse<AuthPayload>>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    saveAuthSession(response.data.token, response.data.user);
    return response.data;
  } catch (error: unknown) {
    throw error;
  }
};

export const login = async (payload: LoginRequest): Promise<AuthPayload> => {
  try {
    const response = await apiRequest<ApiResponse<AuthPayload>>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    saveAuthSession(response.data.token, response.data.user);
    return response.data;
  } catch (error: unknown) {
    throw error;
  }
};

export const logout = async (): Promise<void> => {
  try {
    if (getStoredToken()) {
      await apiRequest<ApiResponse<null>>("/auth/logout", {
        method: "POST",
      });
    }
  } catch (error: unknown) {
    throw error;
  } finally {
    clearAuthSession();
  }
};

export const getMe = async (): Promise<AuthUser> => {
  try {
    const response = await apiRequest<ApiResponse<{ user: AuthUser }>>("/auth/me", {
      method: "GET",
    });

    return response.data.user;
  } catch (error: unknown) {
    throw error;
  }
};

export const updatePassword = async (
  payload: UpdatePasswordRequest
): Promise<string> => {
  try {
    const response = await apiRequest<ApiResponse<null>>("/auth/password", {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    return response.message || "Password updated successfully";
  } catch (error: unknown) {
    throw error;
  }
};
