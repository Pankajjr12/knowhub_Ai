
import { create } from "zustand";

import { documentService } from "./document.service";

import type { Document } from "./document.types";

interface DocumentState {
  documents: Document[];
  loading: boolean;
  uploading: boolean;
  error: string | null;

  fetchDocuments: (workspaceId: string) => Promise<void>;

  uploadDocument: (
    file: File,
    workspaceId: string
  ) => Promise<Document>;

  deleteDocument: (documentId: string) => Promise<void>;

  clearDocuments: () => void;
}

// Prevent older workspace requests from overwriting newer results.
let latestFetchId = 0;

export const useDocumentStore = create<DocumentState>((set) => ({
  documents: [],
  loading: false,
  uploading: false,
  error: null,

  fetchDocuments: async (workspaceId) => {
    const fetchId = ++latestFetchId;

    if (!workspaceId) {
      set({
        documents: [],
        loading: false,
        error: null,
      });
      return;
    }

    // Clear previous workspace data immediately.
    set({
      documents: [],
      loading: true,
      error: null,
    });

    try {
      const documents = await documentService.getAll(workspaceId);

      // Ignore outdated responses.
      if (fetchId !== latestFetchId) return;

      set({
        documents,
        loading: false,
        error: null,
      });
    } catch (error) {
      // Ignore errors from outdated requests.
      if (fetchId !== latestFetchId) return;

      set({
        documents: [],
        loading: false,
        error: "Unable to load documents.",
      });

      throw error;
    }
  },

  uploadDocument: async (file, workspaceId) => {
    set({
      uploading: true,
      error: null,
    });

    try {
      const document = await documentService.upload(
        file,
        workspaceId
      );

      set((state) => ({
        documents: [
          document,
          ...state.documents.filter(
            (item) => item.id !== document.id
          ),
        ],
        uploading: false,
      }));

      return document;
    } catch (error) {
      set({
        uploading: false,
        error: "Unable to upload document.",
      });

      throw error;
    }
  },

  deleteDocument: async (documentId) => {
    set({ error: null });

    try {
      await documentService.delete(documentId);

      set((state) => ({
        documents: state.documents.filter(
          (document) => document.id !== documentId
        ),
      }));
    } catch (error) {
      set({
        error: "Unable to delete document.",
      });

      throw error;
    }
  },

  clearDocuments: () => {
    // Invalidate any pending fetch.
    latestFetchId++;

    set({
      documents: [],
      loading: false,
      uploading: false,
      error: null,
    });
  },
}));
