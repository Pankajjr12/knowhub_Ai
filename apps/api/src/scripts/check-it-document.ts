
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), "apps/api/.env"),
});

async function main() {
  const { prisma } = await import("../lib/prisma");

  try {
    const documents = await prisma.document.findMany({
      where: {
        OR: [
          { name: { contains: "it_operations" } },
          { originalName: { contains: "it_operations" } },
        ],
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        status: true,
        workspaceId: true,
        workspace: {
          select: {
            name: true,
          },
        },
      },
    });

    console.log("IT document search:");

    if (documents.length === 0) {
      console.log("No matching IT document found in MySQL.");
    }

    for (const document of documents) {
      console.log({
        id: document.id,
        name: document.name,
        originalName: document.originalName,
        status: document.status,
        workspaceId: document.workspaceId,
        workspaceName: document.workspace.name,
      });
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
