
import { z } from "zod";

export const uploadDocumentSchema = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
});

export const documentIdSchema = z.object({
  id: z.string().min(1, "Document ID is required"),
});

export type UploadDocumentInput = z.infer<
  typeof uploadDocumentSchema
>;
