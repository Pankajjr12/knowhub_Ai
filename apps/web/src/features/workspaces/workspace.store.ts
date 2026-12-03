
import { create } from "zustand";

import { workspaceService } from "../../features/workspaces/workspace.service";

import type {
  Workspace,
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
} from "../../features/workspaces/workspace.types";

interface WorkspaceState {
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  loading: boolean;
  error: string | null;

  fetchWorkspaces: (accessToken: string) => Promise<void>;

  createWorkspace: (
    accessToken: string,
    input: CreateWorkspaceInput
  ) => Promise<Workspace>;

  updateWorkspace: (
    accessToken: string,
    id: string,
    input: UpdateWorkspaceInput
  ) => Promise<void>;

  deleteWorkspace: (
    accessToken: string,
    id: string
  ) => Promise<void>;

  setActiveWorkspace: (id: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>(
  (set, get) => ({
    workspaces: [],
    activeWorkspaceId: null,
    loading: false,
    error: null,

    fetchWorkspaces: async (accessToken) => {
      set({ loading: true, error: null });

      try {
        const workspaces =
          await workspaceService.getAll(accessToken);

        const currentId = get().activeWorkspaceId;

        const activeExists = workspaces.some(
          (workspace) => workspace.id === currentId
        );

        set({
          workspaces,
          activeWorkspaceId: activeExists
            ? currentId
            : workspaces[0]?.id ?? null,
          loading: false,
        });
      } catch (error) {
        set({
          loading: false,
          error: "Unable to load workspaces",
        });

        throw error;
      }
    },

    createWorkspace: async (accessToken, input) => {
      set({ loading: true, error: null });

      try {
        const workspace = await workspaceService.create(
          accessToken,
          input
        );

        set((state) => ({
          workspaces: [workspace, ...state.workspaces],
          activeWorkspaceId: workspace.id,
          loading: false,
        }));

        return workspace;
      } catch (error) {
        set({
          loading: false,
          error: "Unable to create workspace",
        });

        throw error;
      }
    },

    updateWorkspace: async (accessToken, id, input) => {
      set({ loading: true, error: null });

      try {
        const updated = await workspaceService.update(
          accessToken,
          id,
          input
        );

        set((state) => ({
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === id ? updated : workspace
          ),
          loading: false,
        }));
      } catch (error) {
        set({
          loading: false,
          error: "Unable to update workspace",
        });

        throw error;
      }
    },

    deleteWorkspace: async (accessToken, id) => {
      set({ loading: true, error: null });

      try {
        await workspaceService.delete(accessToken, id);

        set((state) => {
          const workspaces = state.workspaces.filter(
            (workspace) => workspace.id !== id
          );

          return {
            workspaces,
            activeWorkspaceId:
              state.activeWorkspaceId === id
                ? workspaces[0]?.id ?? null
                : state.activeWorkspaceId,
            loading: false,
          };
        });
      } catch (error) {
        set({
          loading: false,
          error: "Unable to delete workspace",
        });

        throw error;
      }
    },

    setActiveWorkspace: (id) => {
      const exists = get().workspaces.some(
        (workspace) => workspace.id === id
      );

      if (exists) {
        set({ activeWorkspaceId: id });
      }
    },
  })
);
