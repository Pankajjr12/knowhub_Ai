
import fs from "fs/promises";
import { prisma } from "../../lib/prisma";
import { qdrantClient } from "../../config/qdrant";
import { extractDocumentText } from "../rag/rag.extractor";
const COLLECTION_NAME =
  process.env.QDRANT_COLLECTION || "knowhub_qwen3_dev";

export class DocumentService {
  // Check workspace ownership
  async verifyWorkspaceOwnership(
    userId: string,
    workspaceId: string
  ) {
    return prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        ownerId: userId,
      },
    });
  }

  // Save uploaded document
  async create(
    userId: string,
    workspaceId: string,
    file: Express.Multer.File
  ) {
    const workspace = await this.verifyWorkspaceOwnership(
      userId,
      workspaceId
    );

    if (!workspace) {
      throw new Error("WORKSPACE_NOT_FOUND");
    }

    return prisma.document.create({
      data: {
        name: file.originalname,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        storagePath: file.path,
        status: "UPLOADED",
        workspaceId,
      },
    });
  }

  // Get documents belonging to user's workspace
  async findAll(userId: string, workspaceId: string) {
    const workspace = await this.verifyWorkspaceOwnership(
      userId,
      workspaceId
    );

    if (!workspace) {
      throw new Error("WORKSPACE_NOT_FOUND");
    }

    return prisma.document.findMany({
      where: {
        workspaceId,
        workspace: {
          ownerId: userId,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  // Get one document
  async findById(userId: string, documentId: string) {
    return prisma.document.findFirst({
      where: {
        id: documentId,
        workspace: {
          ownerId: userId,
        },
      },
    });
  }


  // Get extracted document content for preview
  async getContent(userId: string, documentId: string) {
    const document = await this.findById(userId, documentId);

    if (!document) {
      return null;
    }

    const extracted = await extractDocumentText(
      document.storagePath
    );

    return {
      id: document.id,
      name: document.name,
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      status: document.status,
      updatedAt: document.updatedAt,
      fileType: extracted.fileType,
      text: extracted.text,
    };
  }
  // Delete document

  async delete(userId: string, documentId: string) {
    const document = await this.findById(userId, documentId);

    if (!document) {
      return false;
    }

    // 1. Delete document vectors from Qdrant.
    await qdrantClient.delete(COLLECTION_NAME, {
      filter: {
        must: [
          {
            key: "documentId",
            match: {
              value: document.id,
            },
          },
        ],
      },
      wait: true,
    });

    // 2. Delete document record from MySQL.
    await prisma.document.delete({
      where: {
        id: document.id,
      },
    });

    // 3. Delete physical uploaded file.
    try {
      await fs.unlink(document.storagePath);
    } catch (error) {
      console.error(
        "Unable to delete document file:",
        error
      );
    }

    return true;
  }

}

export const documentService = new DocumentService();
