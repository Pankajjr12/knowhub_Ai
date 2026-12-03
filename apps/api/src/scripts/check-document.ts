
import fs from "node:fs";
import path from "node:path";
import { prisma } from "../lib/prisma";

async function main() {
  const documents = await prisma.document.findMany({
    select: {
      id: true,
      originalName: true,
      status: true,
      errorMessage: true,
      workspaceId: true,
      storagePath: true,
    },
  });

  const results = documents.map((document) => {
    const absolutePath = path.resolve(document.storagePath);

    return {
      id: document.id,
      originalName: document.originalName,
      status: document.status,
      errorMessage: document.errorMessage,
      workspaceId: document.workspaceId,
      storagePath: document.storagePath,
      absolutePath,
      fileExists: fs.existsSync(absolutePath),
    };
  });

  console.log(JSON.stringify(results, null, 2));
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
