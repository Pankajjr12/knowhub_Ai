
import { api } from "../../services/api";

import type {
  AuthResponse,
  LoginCredentials,
  RegisterCredentials,
  UpdateProfileData,
  ChangePasswordData,
  User,
} from "./auth.types";

export const authService = {
  // Register user
  register: async (
    data: RegisterCredentials
  ): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>(
      "/auth/register",
      data
    );

    return response.data;
  },

  // Login user
  login: async (
    data: LoginCredentials
  ): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>(
      "/auth/login",
      data
    );

    return response.data;
  },

  // Refresh access token using HTTP-only cookie
  refresh: async (): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>(
      "/auth/refresh"
    );

    return response.data;
  },

  // Get logged-in user
  getMe: async (): Promise<{ user: User }> => {
    const response = await api.get("/auth/me");

    return response.data;
  },

  // Update profile
  updateProfile: async (
    data: UpdateProfileData
  ): Promise<{ success: boolean; user: User }> => {
    const response = await api.patch("/auth/profile", data);

    return response.data;
  },

  // Change password
  changePassword: async (
    data: ChangePasswordData
  ): Promise<{ success: boolean; message: string }> => {
    const response = await api.patch(
      "/auth/change-password",
      data
    );

    return response.data;
  },

  // Logout
  logout: async (): Promise<void> => {
    await api.post("/auth/logout");
  },
};
