
import type { Response, NextFunction } from "express";

import type { AuthRequest } from "../../middleware/auth.middleware";

import { documentService } from "../documents/document.service";
import { retrieveRelevantChunks } from "../rag/rag.retriever";

export async function searchController(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({
        message: "Unauthorized.",
      });
      return;
    }

    const {
      workspaceId,
      documentId,
      query,
      topK,
    } = req.body;

    // Validate required fields.
    if (
      typeof workspaceId !== "string" ||
      !workspaceId.trim() ||
      typeof documentId !== "string" ||
      !documentId.trim() ||
      typeof query !== "string" ||
      !query.trim()
    ) {
      res.status(400).json({
        message: "workspaceId, documentId and query are required.",
      });
      return;
    }

    const requestedTopK = topK ?? 5;

    if (
      !Number.isInteger(requestedTopK) ||
      requestedTopK < 1 ||
      requestedTopK > 20
    ) {
      res.status(400).json({
        message: "topK must be between 1 and 20.",
      });
      return;
    }

    // Verify workspace ownership.
    const workspace =
      await documentService.verifyWorkspaceOwnership(
        userId,
        workspaceId
      );

    if (!workspace) {
      res.status(404).json({
        message: "Workspace not found or access denied.",
      });
      return;
    }

    // Verify document ownership.
    const document = await documentService.findById(
      userId,
      documentId
    );

    if (!document || document.workspaceId !== workspaceId) {
      res.status(404).json({
        message: "Document not found in the selected workspace.",
      });
      return;
    }

    // Only completed documents can be searched.
    if (document.status !== "COMPLETED") {
      res.status(400).json({
        message: "Selected document is not ready for searching.",
      });
      return;
    }

    console.log("SEARCH REQUEST:", {
      workspaceId,
      documentId,
      selectedDocumentName: document.name,
      query: query.trim(),
    });

    // Search ONLY inside the selected document.
    const results = await retrieveRelevantChunks(
      workspaceId,
      query.trim(),
      requestedTopK,
      documentId
    );

    // Safety check: never return chunks from another document.
    const filteredResults = results.filter(
      (result) => result.documentId === documentId
    );

    console.log("DOCUMENT SEARCH RESULTS:", {
      selectedDocument: document.name,
      selectedDocumentId: documentId,
      returnedResults: filteredResults.length,
      returnedFilenames: filteredResults.map(
        (result) => result.filename
      ),
    });

    res.status(200).json({
      success: true,
      message: "Document-specific search completed successfully.",
      data: {
        query: query.trim(),
        documentId,
        documentName: document.name,
        totalResults: filteredResults.length,
        results: filteredResults,
      },
    });
  } catch (error) {
    console.error("DOCUMENT SEARCH API ERROR:", error);
    next(error);
  }
}
