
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

  // Save uploaded document directly in TiDB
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

    if (!file.buffer) {
      throw new Error("FILE_BUFFER_MISSING");
    }

    return prisma.document.create({
      data: {
        name: file.originalname,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        storagePath: `tidb://${file.originalname}`,
        fileData: new Uint8Array(file.buffer),
        status: "UPLOADED",
        workspaceId,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        mimeType: true,
        size: true,
        storagePath: true,
        status: true,
        errorMessage: true,
        workspaceId: true,
        createdAt: true,
        updatedAt: true,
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
      select: {
        id: true,
        name: true,
        originalName: true,
        mimeType: true,
        size: true,
        storagePath: true,
        status: true,
        errorMessage: true,
        workspaceId: true,
        createdAt: true,
        updatedAt: true,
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
      select: {
        id: true,
        name: true,
        originalName: true,
        mimeType: true,
        size: true,
        storagePath: true,
        status: true,
        errorMessage: true,
        workspaceId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // Get extracted document content for preview
  async getContent(userId: string, documentId: string) {
    const document = await prisma.document.findFirst({
      where: {
        id: documentId,
        workspace: {
          ownerId: userId,
        },
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        mimeType: true,
        size: true,
        status: true,
        updatedAt: true,
        fileData: true,
      },
    });

    if (!document) {
      return null;
    }

    if (!document.fileData) {
      throw new Error("DOCUMENT_FILE_NOT_FOUND");
    }

    const extracted = await extractDocumentText(
      Buffer.from(document.fileData),
      document.originalName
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

    // 1. Delete document vectors from Qdrant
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

    // 2. Delete document record and binary data from TiDB
    await prisma.document.delete({
      where: {
        id: document.id,
      },
    });

    return true;
  }
}

export const documentService = new DocumentService();
