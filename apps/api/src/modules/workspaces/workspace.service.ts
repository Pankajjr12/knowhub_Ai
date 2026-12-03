
import fs from "node:fs/promises";

import { prisma } from "../../lib/prisma";
import { qdrantClient } from "../../config/qdrant";

import type {
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
} from "./workspace.validation";

const COLLECTION_NAME =
  process.env.QDRANT_COLLECTION || "knowhub_qwen3_dev";

export class WorkspaceService {
  async create(userId: string, data: CreateWorkspaceInput) {
    return prisma.workspace.create({
      data: {
        name: data.name,
        description: data.description,
        ownerId: userId,
      },
    });
  }

  async findAll(userId: string) {
    return prisma.workspace.findMany({
      where: {
        ownerId: userId,
      },
      orderBy: {
        updatedAt: "desc",
      },
    });
  }

  async findById(userId: string, workspaceId: string) {
    return prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        ownerId: userId,
      },
    });
  }

  async update(
    userId: string,
    workspaceId: string,
    data: UpdateWorkspaceInput
  ) {
    const workspace = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        ownerId: userId,
      },
    });

    if (!workspace) {
      return null;
    }

    return prisma.workspace.update({
      where: {
        id: workspaceId,
      },
      data,
    });
  }

  async delete(userId: string, workspaceId: string) {
    // 1. Verify workspace ownership and retrieve documents.
    const workspace = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        ownerId: userId,
      },
      include: {
        documents: {
          select: {
            id: true,
            storagePath: true,
          },
        },
      },
    });

    if (!workspace) {
      return false;
    }

    // 2. Delete all Qdrant vectors belonging to this workspace.
    await qdrantClient.delete(COLLECTION_NAME, {
      filter: {
        must: [
          {
            key: "workspaceId",
            match: {
              value: workspaceId,
            },
          },
        ],
      },
      wait: true,
    });

    // 3. Delete workspace and cascading MySQL records.
    await prisma.workspace.delete({
      where: {
        id: workspaceId,
      },
    });

    // 4. Delete physical uploaded files.
    for (const document of workspace.documents) {
      try {
        await fs.unlink(document.storagePath);
      } catch (error) {
        console.error(
          `Unable to delete uploaded file for document ${document.id}:`,
          error
        );
      }
    }

    return true;
  }
}

export const workspaceService = new WorkspaceService();
