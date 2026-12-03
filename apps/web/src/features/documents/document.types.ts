export type DocumentStatus =
  | "UPLOADED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface Document {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  storagePath: string;
  status: DocumentStatus;
  errorMessage: string | null;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentApiResponse<T> {
  message: string;
  data: T;
}
