
import { Router } from "express";

import {
  authenticate,
  type AuthRequest,
} from "../../middleware/auth.middleware";

import { documentController } from "./document.controller";
import { documentUpload } from "./document.upload";
import { validateDocumentFile } from "./document-file-validation";

const router = Router();

// All document routes require authentication
router.use(authenticate);

// Upload document
router.post(
  "/upload",
  documentUpload.single("file"),
  validateDocumentFile,
  (req, res, next) =>
    documentController.upload(req as AuthRequest, res, next)
);

// Get all documents in a workspace
router.get(
  "/",
  (req, res, next) =>
    documentController.findAll(req as AuthRequest, res, next)
);

// Get extracted document content for preview
router.get(
  "/:id/content",
  (req, res, next) =>
    documentController.getContent(req as AuthRequest, res, next)
);

// Get document by ID
router.get(
  "/:id",
  (req, res, next) =>
    documentController.findById(req as AuthRequest, res, next)
);

// Delete document
router.delete(
  "/:id",
  (req, res, next) =>
    documentController.delete(req as AuthRequest, res, next)
);

export default router;
