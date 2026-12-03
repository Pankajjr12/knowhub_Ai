import { api } from "../../services/api";

import type {
  Document,
  DocumentApiResponse,
} from "./document.types";

export interface DocumentContent {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: "UPLOADED" | "PROCESSING" | "COMPLETED" | "FAILED";
  updatedAt: string;
  fileType: "pdf" | "docx" | "txt" | "md";
  text: string;
}

export const documentService = {
  async getAll(workspaceId: string): Promise<Document[]> {
    const response = await api.get<
      DocumentApiResponse<Document[]>
    >("/documents", {
      params: { workspaceId },
    });

    return response.data.data;
  },

  async getById(documentId: string): Promise<Document> {
    const response = await api.get<
      DocumentApiResponse<Document>
    >(`/documents/${documentId}`);

    return response.data.data;
  },

  async getContent(documentId: string): Promise<DocumentContent> {
    const response = await api.get<DocumentApiResponse<DocumentContent>>(
      `/documents/${documentId}/content`
    );

    return response.data.data;
  },
  async upload(
    file: File,
    workspaceId: string
  ): Promise<Document> {
    const formData = new FormData();

    formData.append("file", file);
    formData.append("workspaceId", workspaceId);

    const response = await api.post("/documents/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data.data;
  },

  async delete(documentId: string): Promise<void> {
    await api.delete(`/documents/${documentId}`);
  },
};
