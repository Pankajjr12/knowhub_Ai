
export interface Workspace {
    id: string;
    name: string;
    description: string | null;
    ownerId: string;
    createdAt: string;
    updatedAt: string;
  }

  export interface CreateWorkspaceInput {
    name: string;
    description?: string;
  }

  export interface UpdateWorkspaceInput {
    name?: string;
    description?: string | null;
  }

  export interface WorkspaceResponse {
    message: string;
    data: Workspace;
  }

  export interface WorkspacesResponse {
    message: string;
    data: Workspace[];
  }
