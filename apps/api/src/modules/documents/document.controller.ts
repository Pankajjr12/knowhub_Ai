
import type {
  Response,
  NextFunction,
} from "express";

import type { AuthRequest } from "../../middleware/auth.middleware";

import { documentService } from "./document.service";

import { processDocument } from "../rag/rag.processor";

export class DocumentController {
  // Upload document

  async upload(
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.userId;
      const file = req.file;
      const workspaceId = req.body.workspaceId;

      if (!userId) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      if (!file) {
        return res.status(400).json({
          message: "Please select a document to upload",
        });
      }

      if (
        typeof workspaceId !== "string" ||
        !workspaceId.trim()
      ) {
        return res.status(400).json({
          message: "Workspace ID is required",
        });
      }

      const document = await documentService.create(
        userId,
        workspaceId,
        file
      );

      // Start RAG processing in the background.
      void processDocument(document.id).catch((error) => {
        console.error(
          `Background processing failed for document ${document.id}:`,
          error
        );
      });

      return res.status(201).json({
        message: "Document uploaded successfully. Processing started.",
        data: document,
      });
    } catch (error) {
      // Remove uploaded file if database save fails.
      if (req.file) {
        const fs = await import("fs/promises");

        await fs.unlink(req.file.path).catch(() => undefined);
      }

      if (
        error instanceof Error &&
        error.message === "WORKSPACE_NOT_FOUND"
      ) {
        return res.status(404).json({
          message: "Workspace not found",
        });
      }

      next(error);
    }
  }

  // Get all documents
  async findAll(
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.userId;
      const workspaceId = req.query.workspaceId;

      if (!userId) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      if (
        typeof workspaceId !== "string" ||
        !workspaceId.trim()
      ) {
        return res.status(400).json({
          message: "Workspace ID is required",
        });
      }

      const documents = await documentService.findAll(
        userId,
        workspaceId
      );

      return res.status(200).json({
        message: "Documents retrieved successfully",
        data: documents,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "WORKSPACE_NOT_FOUND"
      ) {
        return res.status(404).json({
          message: "Workspace not found",
        });
      }

      next(error);
    }
  }

  // Get document by ID
  async findById(
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.userId;
      const documentId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      if (typeof documentId !== "string") {
        return res.status(400).json({
          message: "Invalid document ID",
        });
      }

      const document = await documentService.findById(
        userId,
        documentId
      );

      if (!document) {
        return res.status(404).json({
          message: "Document not found",
        });
      }

      return res.status(200).json({
        message: "Document retrieved successfully",
        data: document,
      });
    } catch (error) {
      next(error);
    }
  }

  // Get extracted document content
  async getContent(
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.userId;
      const documentId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      if (typeof documentId !== "string" || !documentId.trim()) {
        return res.status(400).json({
          message: "Invalid document ID",
        });
      }

      const content = await documentService.getContent(
        userId,
        documentId
      );

      if (!content) {
        return res.status(404).json({
          message: "Document not found",
        });
      }

      return res.status(200).json({
        message: "Document content retrieved successfully",
        data: content,
      });
    } catch (error) {
      next(error);
    }
  }

  // Delete document
  async delete(
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.userId;
      const documentId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      if (typeof documentId !== "string") {
        return res.status(400).json({
          message: "Invalid document ID",
        });
      }

      const deleted = await documentService.delete(
        userId,
        documentId
      );

      if (!deleted) {
        return res.status(404).json({
          message: "Document not found",
        });
      }

      return res.status(200).json({
        message: "Document deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }
}

export const documentController = new DocumentController();
