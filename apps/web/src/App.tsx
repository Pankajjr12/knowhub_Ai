
import React, { useEffect } from "react";

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

import DashboardPage from "./pages/DashboardPage";
import DocumentsPage from "./pages/DocumentsPage";
import ChatPage from "./pages/ChatPage";
import SearchPage from "./pages/SearchPage";
import UploadPage from "./pages/UploadPage";
import SettingsPage from "./pages/SettingsPage";

import ProtectedRoute from "./features/auth/ProtectedRoute";
import { useAuthStore } from "./features/auth/auth.store";
import { useThemeStore } from "./store/theme.store";

import AppLayout from "./layouts/AppLayout";

function AppRoutes() {
  const initializeAuth = useAuthStore(
    (state) => state.initializeAuth
  );

  const logout = useAuthStore(
    (state) => state.logout
  );

  const theme = useThemeStore(
    (state) => state.theme
  );

  // Initialize authentication and handle expired sessions
  useEffect(() => {
    void initializeAuth();

    const handleSessionExpired = () => {
      void logout();
    };

    window.addEventListener(
      "auth:session-expired",
      handleSessionExpired
    );

    return () => {
      window.removeEventListener(
        "auth:session-expired",
        handleSessionExpired
      );
    };
  }, [initializeAuth, logout]);

  // Apply Light, Dark, or System theme
  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = (mode: "light" | "dark") => {
      root.classList.toggle("dark", mode === "dark");
      root.style.colorScheme = mode;
    };

    if (theme === "system") {
      const mediaQuery = window.matchMedia(
        "(prefers-color-scheme: dark)"
      );

      applyTheme(
        mediaQuery.matches ? "dark" : "light"
      );

      const handleThemeChange = (
        event: MediaQueryListEvent
      ) => {
        applyTheme(
          event.matches ? "dark" : "light"
        );
      };

      mediaQuery.addEventListener(
        "change",
        handleThemeChange
      );

      return () => {
        mediaQuery.removeEventListener(
          "change",
          handleThemeChange
        );
      };
    }

    applyTheme(theme);
  }, [theme]);

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={<LoginPage />}
      />

      <Route
        path="/register"
        element={<RegisterPage />}
      />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route
            path="/dashboard"
            element={<DashboardPage />}
          />

          <Route
            path="/documents"
            element={<DocumentsPage />}
          />

          <Route
            path="/upload"
            element={<UploadPage />}
          />

          <Route
            path="/chat"
            element={<ChatPage />}
          />

          <Route
            path="/search"
            element={<SearchPage />}
          />

          <Route
            path="/settings"
            element={<SettingsPage />}
          />
        </Route>
      </Route>

      {/* Default routes */}
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
