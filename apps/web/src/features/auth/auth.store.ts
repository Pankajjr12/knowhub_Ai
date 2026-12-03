
import { create } from "zustand";

import { authService } from "./auth.service";
import { setAccessToken } from "../../services/api";

import type {
  AuthState,
  User,
} from "./auth.types";

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
  initialized: false,

  // LOGIN
  login: async (data) => {
    set({ isLoading: true });

    try {
      const response = await authService.login(data);

      setAccessToken(response.accessToken);

      set({
        user: response.user,
        accessToken: response.accessToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  // REGISTER
  register: async (data) => {
    set({ isLoading: true });

    try {
      const response = await authService.register(data);

      setAccessToken(response.accessToken);

      set({
        user: response.user,
        accessToken: response.accessToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  // UPDATE PROFILE
  updateProfile: async (data) => {
    set({ isLoading: true });

    try {
      const response = await authService.updateProfile(data);

      set({
        user: response.user,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  // CHANGE PASSWORD
  changePassword: async (data) => {
    set({ isLoading: true });

    try {
      await authService.changePassword(data);

      // Password change revokes server-side sessions.
      // Clear the local authentication state as well.
      try {
        await authService.logout();
      } catch {
        // The password endpoint already revoked sessions.
      }

      setAccessToken(null);

      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  // LOGOUT
  logout: async () => {
    try {
      await authService.logout();
    } finally {
      setAccessToken(null);

      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
      });
    }
  },

  // RESTORE SESSION AFTER REFRESHING BROWSER
  initializeAuth: async () => {
    if (get().initialized || get().isLoading) return;

    set({ isLoading: true });

    try {
      const response = await authService.refresh();

      setAccessToken(response.accessToken);

      set({
        user: response.user,
        accessToken: response.accessToken,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
      });
    } catch {
      setAccessToken(null);

      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
      });
    }
  },
}));
