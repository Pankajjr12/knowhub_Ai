
import { api } from "../../services/api";

import type {
  Workspace,
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
  WorkspaceResponse,
  WorkspacesResponse,
} from "./workspace.types";

const authConfig = (accessToken: string) => ({
  headers: {
    Authorization: `Bearer ${accessToken}`,
  },
});

export const workspaceService = {
  async getAll(accessToken: string): Promise<Workspace[]> {
    const response = await api.get<WorkspacesResponse>(
      "/workspaces",
      authConfig(accessToken)
    );

    return response.data.data;
  },

  async getById(
    accessToken: string,
    workspaceId: string
  ): Promise<Workspace> {
    const response = await api.get<WorkspaceResponse>(
      `/workspaces/${workspaceId}`,
      authConfig(accessToken)
    );

    return response.data.data;
  },

  async create(
    accessToken: string,
    input: CreateWorkspaceInput
  ): Promise<Workspace> {
    const response = await api.post<WorkspaceResponse>(
      "/workspaces",
      input,
      authConfig(accessToken)
    );

    return response.data.data;
  },

  async update(
    accessToken: string,
    workspaceId: string,
    input: UpdateWorkspaceInput
  ): Promise<Workspace> {
    const response = await api.patch<WorkspaceResponse>(
      `/workspaces/${workspaceId}`,
      input,
      authConfig(accessToken)
    );

    return response.data.data;
  },

  async delete(
    accessToken: string,
    workspaceId: string
  ): Promise<void> {
    await api.delete(
      `/workspaces/${workspaceId}`,
      authConfig(accessToken)
    );
  },
};
