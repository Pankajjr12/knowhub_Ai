import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  AlertTriangle,
  Check,
  LoaderCircle,
  Pencil,
  Settings,
  Trash2,
  X,
  Briefcase,
  User,
  Lock,
  Sun,
  Moon,
  Monitor,
  BrainCircuit,
  Database,
  ShieldCheck,
} from "lucide-react";

import { useAuthStore } from "../features/auth/auth.store";
import { useWorkspaceStore } from "../features/workspaces/workspace.store";
import type { Workspace } from "../features/workspaces/workspace.types";
import { useThemeStore, type ThemeMode } from "../store/theme.store";

export default function SettingsPage() {
  const navigate = useNavigate();

  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const changePassword = useAuthStore((state) => state.changePassword);

  const {
    workspaces,
    loading,
    error,
    fetchWorkspaces,
    updateWorkspace,
    deleteWorkspace,
  } = useWorkspaceStore();

  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  // Workspace state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceDescription, setWorkspaceDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Profile state
  const [profileName, setProfileName] = useState(user?.name ?? "");
  const [profileEmail, setProfileEmail] = useState(user?.email ?? "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    setProfileName(user?.name ?? "");
    setProfileEmail(user?.email ?? "");
  }, [user?.name, user?.email]);

  useEffect(() => {
    if (accessToken) {
      void fetchWorkspaces(accessToken).catch(() => {
        setActionError("Unable to load your workspaces.");
      });
    }
  }, [accessToken, fetchWorkspaces]);

  const getErrorMessage = (error: unknown, fallback: string) => {
    const responseError = error as {
      response?: {
        data?: {
          message?: string;
        };
      };
    };

    return responseError.response?.data?.message || fallback;
  };

  // Profile update
  const handleProfileUpdate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (profileName.trim().length < 2 || profileName.trim().length > 50) {
      setProfileError("Name must contain between 2 and 50 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileEmail.trim())) {
      setProfileError("Please enter a valid email address.");
      return;
    }

    try {
      setProfileSaving(true);
      setProfileError("");
      setProfileSuccess("");

      await updateProfile({
        name: profileName.trim(),
        email: profileEmail.trim(),
      });

      setProfileSuccess("Profile updated successfully.");
    } catch (error) {
      setProfileError(getErrorMessage(error, "Unable to update your profile."));
    } finally {
      setProfileSaving(false);
    }
  };

  // Password change
  const handlePasswordChange = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setPasswordError("");

    if (!currentPassword) {
      setPasswordError("Enter your current password.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("New password must contain at least 8 characters.");
      return;
    }

    if (
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      setPasswordError(
        "Password must contain uppercase, lowercase, and numeric characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    try {
      setPasswordSaving(true);

      await changePassword({
        currentPassword,
        newPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      navigate("/login", { replace: true });
    } catch (error) {
      setPasswordError(
        getErrorMessage(error, "Unable to change your password.")
      );
      setPasswordSaving(false);
    }
  };

  // Workspace management
  const startEditing = (workspace: Workspace) => {
    setEditingId(workspace.id);
    setWorkspaceName(workspace.name);
    setWorkspaceDescription(workspace.description ?? "");
    setActionError("");
    setSuccessMessage("");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setWorkspaceName("");
    setWorkspaceDescription("");
  };

  const handleUpdate = async (workspaceId: string) => {
    if (!accessToken) return;

    if (workspaceName.trim().length < 2) {
      setActionError("Workspace name must contain at least 2 characters.");
      return;
    }

    if (workspaceName.trim().length > 50) {
      setActionError("Workspace name cannot exceed 50 characters.");
      return;
    }

    if (workspaceDescription.length > 500) {
      setActionError("Description cannot exceed 500 characters.");
      return;
    }

    try {
      setSaving(true);
      setActionError("");
      setSuccessMessage("");

      await updateWorkspace(accessToken, workspaceId, {
        name: workspaceName.trim(),
        description: workspaceDescription.trim(),
      });

      setEditingId(null);
      setSuccessMessage("Workspace updated successfully.");
    } catch {
      setActionError("Unable to update workspace. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (workspace: Workspace) => {
    if (!accessToken) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${workspace.name}"?\n\n` +
        "This permanently deletes the workspace, its documents, uploaded files, " +
        "Qdrant vectors, conversations, and messages.\n\n" +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      setDeletingId(workspace.id);
      setActionError("");
      setSuccessMessage("");

      await deleteWorkspace(accessToken, workspace.id);

      if (editingId === workspace.id) {
        cancelEditing();
      }

      setSuccessMessage(`Workspace "${workspace.name}" deleted successfully.`);
    } catch {
      setActionError("Unable to delete workspace. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const themeOptions: {
    value: ThemeMode;
    label: string;
    description: string;
    icon: React.ElementType;
  }[] = [
    {
      value: "light",
      label: "Light",
      description: "Use the light appearance.",
      icon: Sun,
    },
    {
      value: "dark",
      label: "Dark",
      description: "Use the dark appearance.",
      icon: Moon,
    },
    {
      value: "system",
      label: "System",
      description: "Follow your device appearance.",
      icon: Monitor,
    },
  ];

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

  const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

  const cardClass =
    "overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 p-4 sm:p-6 lg:p-8">
      {/* Page heading */}
      <div>
        <div className="mb-2 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-500/10 p-3 text-indigo-500">
            <Settings size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Settings
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage your KnowHub AI account and application preferences.
            </p>
          </div>
        </div>
      </div>

      {/* Profile */}
      <section className={cardClass}>
        <div className="border-b border-gray-200 p-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <User className="text-indigo-500" size={21} />
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Profile
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Update your account name and email address.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleProfileUpdate} className="space-y-4 p-5">
          {profileError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
              {profileError}
            </div>
          )}

          {profileSuccess && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/30 dark:text-green-400">
              {profileSuccess}
            </div>
          )}

          <div>
            <label className={labelClass}>Full name</label>
            <input
              value={profileName}
              onChange={(event) => setProfileName(event.target.value)}
              maxLength={50}
              required
              className={inputClass}
              placeholder="Your name"
            />
          </div>

          <div>
            <label className={labelClass}>Email address</label>
            <input
              type="email"
              value={profileEmail}
              onChange={(event) => setProfileEmail(event.target.value)}
              required
              className={inputClass}
              placeholder="you@example.com"
            />
          </div>

          <button
            type="submit"
            disabled={profileSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {profileSaving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Check size={16} />
            )}
            Save profile
          </button>
        </form>
      </section>

      {/* Password and security */}
      <section className={cardClass}>
        <div className="border-b border-gray-200 p-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-indigo-500" size={21} />
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Password & Security
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Change your account password.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4 p-5">
          {passwordError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
              {passwordError}
            </div>
          )}

          <div>
            <label className={labelClass}>Current password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>New password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              At least 8 characters, including uppercase, lowercase, and a
              number.
            </p>
          </div>

          <div>
            <label className={labelClass}>Confirm new password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              required
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={passwordSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {passwordSaving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Lock size={16} />
            )}
            Change password
          </button>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Changing your password revokes your existing refresh sessions. You
            will need to sign in again.
          </p>
        </form>
      </section>

      {/* Appearance */}
      <section className={cardClass}>
        <div className="border-b border-gray-200 p-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <Sun className="text-indigo-500" size={21} />
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Appearance
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Choose how KnowHub AI looks on your device.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 p-5 sm:grid-cols-3">
          {themeOptions.map((option) => {
            const Icon = option.icon;
            const selected = theme === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTheme(option.value)}
                aria-pressed={selected}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                  selected
                    ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500 dark:bg-indigo-500/10"
                    : "border-gray-200 hover:border-indigo-300 dark:border-gray-700 dark:hover:border-indigo-500"
                }`}
              >
                <Icon
                  size={21}
                  className={
                    selected
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-gray-500 dark:text-gray-400"
                  }
                />

                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {option.label}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {option.description}
                  </p>
                </div>

                {selected && (
                  <Check
                    size={17}
                    className="shrink-0 text-indigo-600 dark:text-indigo-400"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* AI and RAG configuration */}
      <section className={cardClass}>
        <div className="border-b border-gray-200 p-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <BrainCircuit className="text-indigo-500" size={21} />
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                AI & RAG Configuration
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Current local development configuration. These settings are
                read-only.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
            <div className="mb-2 flex items-center gap-2 text-gray-500 dark:text-gray-400">
              <BrainCircuit size={17} />
              <span className="text-xs font-medium uppercase tracking-wide">
                LLM Provider
              </span>
            </div>
            <p className="font-semibold text-gray-900 dark:text-white">
              Ollama
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Model: qwen2.5:1.5b
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
            <div className="mb-2 flex items-center gap-2 text-gray-500 dark:text-gray-400">
              <BrainCircuit size={17} />
              <span className="text-xs font-medium uppercase tracking-wide">
                Embedding Provider
              </span>
            </div>
            <p className="font-semibold text-gray-900 dark:text-white">
              Ollama
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Model: qwen3-embedding:0.6b
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
            <div className="mb-2 flex items-center gap-2 text-gray-500 dark:text-gray-400">
              <Database size={17} />
              <span className="text-xs font-medium uppercase tracking-wide">
                Vector Database
              </span>
            </div>
            <p className="font-semibold text-gray-900 dark:text-white">
              Qdrant
            </p>
            <p className="mt-1 break-all text-sm text-gray-500 dark:text-gray-400">
              Collection: knowhub_qwen3_dev
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
            <div className="mb-2 flex items-center gap-2 text-gray-500 dark:text-gray-400">
              <Database size={17} />
              <span className="text-xs font-medium uppercase tracking-wide">
                Embedding Dimensions
              </span>
            </div>
            <p className="font-semibold text-gray-900 dark:text-white">1024</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Distance: Cosine
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700 sm:col-span-2">
            <div className="mb-2 flex items-center gap-2 text-gray-500 dark:text-gray-400">
              <Settings size={17} />
              <span className="text-xs font-medium uppercase tracking-wide">
                Minimum Retrieval Score
              </span>
            </div>
            <p className="font-semibold text-gray-900 dark:text-white">0.40</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Minimum similarity score configured for document retrieval.
            </p>
          </div>
        </div>

        <div className="mx-5 mb-5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-400">
          API keys, passwords, and other sensitive environment variables are
          intentionally not displayed here. Provider configuration is managed
          through the API environment settings.
        </div>
      </section>

      {/* Workspace Management */}

      {/* AI and RAG configuration */}
      <section className={cardClass}>
        <div className="border-b border-gray-200 p-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <BrainCircuit className="text-indigo-500" size={21} />
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                AI & RAG Configuration
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                View your current AI models and retrieval pipeline settings.
              </p>
            </div>
            <span className="ml-auto rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
              Local Development
            </span>
          </div>
        </div>

        <div className="space-y-6 p-5">
          {/* AI Providers */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
              AI Providers
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <div className="mb-3 flex items-center gap-2 text-indigo-500">
                  <BrainCircuit size={19} />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Language Model
                  </span>
                </div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  Ollama
                </p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  qwen2.5:1.5b
                </p>
                <span className="mt-3 inline-block rounded-full bg-green-100 px-2.5 py-1 text-xs text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  Local provider
                </span>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <div className="mb-3 flex items-center gap-2 text-indigo-500">
                  <BrainCircuit size={19} />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Embedding Model
                  </span>
                </div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  Ollama
                </p>
                <p className="mt-1 break-all text-sm text-gray-500 dark:text-gray-400">
                  qwen3-embedding:0.6b
                </p>
                <span className="mt-3 inline-block rounded-full bg-green-100 px-2.5 py-1 text-xs text-green-700 dark:bg-green-900/30 dark:text-green-400">
                  Local provider
                </span>
              </div>
            </div>
          </div>

          {/* Vector Database */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
              Vector Database
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <div className="mb-2 flex items-center gap-2 text-indigo-500">
                  <Database size={18} />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Database
                  </span>
                </div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  Qdrant
                </p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Vector database
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <div className="mb-2 flex items-center gap-2 text-indigo-500">
                  <Database size={18} />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Collection
                  </span>
                </div>
                <p className="break-all font-semibold text-gray-900 dark:text-white">
                  knowhub_qwen3_dev
                </p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Active collection name
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Vector Dimensions
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  1024
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Distance Metric
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  Cosine
                </p>
              </div>
            </div>
          </div>

          {/* Retrieval Configuration */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
              Retrieval Configuration
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Top-K Results
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  5
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Maximum relevant chunks returned
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Candidate Fetch Limit
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  10
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Candidates fetched before filtering
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700 sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Minimum Retrieval Score
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  0.40
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Minimum similarity score for accepting a retrieved chunk. The
                  API falls back to 0.30 if RAG_MIN_SCORE is not configured.
                </p>
              </div>
            </div>
          </div>

          {/* Document Chunking */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
              Document Chunking
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Chunk Size
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  1000
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Characters per chunk
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Chunk Overlap
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                  150
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Shared characters between chunks
                </p>
              </div>
            </div>
          </div>

          {/* Security Notice */}
          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
            <ShieldCheck
              size={20}
              className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
            />
            <div>
              <h3 className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                Configuration is read-only
              </h3>
              <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
                These values describe the current local development setup.
                Provider credentials, API keys, passwords, and sensitive
                environment variables are never displayed here. Configuration is
                managed by the API environment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Workspace deletion warning */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
        <AlertTriangle
          className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
          size={20}
        />

        <div>
          <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            Important: Workspace deletion is permanent
          </h3>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            Deleting a workspace also removes its documents, conversations,
            uploaded files, and associated vector data.
          </p>
        </div>
      </div>
    </div>
  );
}
