
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), "apps/api/.env"),
});

async function main() {
  const { prisma } = await import("../lib/prisma");
  const { qdrantClient } = await import("../config/qdrant");

  const workspaceId = "cmwz1jxtt0002xwtvt54aemtq";

  const collection =
    process.env.QDRANT_COLLECTION || "knowhub_qwen3_dev";

  try {
    console.log("\n========== MYSQL DOCUMENTS ==========\n");

    const documents = await prisma.document.findMany({
      where: { workspaceId },
      select: {
        id: true,
        name: true,
        status: true,
      },
      orderBy: { createdAt: "desc" },
    });

    console.log("MySQL document count:", documents.length);

    for (const document of documents) {
      console.log({
        id: document.id,
        name: document.name,
        status: document.status,
      });
    }

    console.log("\n========== QDRANT DOCUMENTS ==========\n");

    const response = await qdrantClient.scroll(collection, {
      filter: {
        must: [
          {
            key: "workspaceId",
            match: { value: workspaceId },
          },
        ],
      },
      limit: 1000,
      with_payload: true,
      with_vector: false,
    });

    const documentCounts = new Map<
      string,
      { filename: string; chunks: number }
    >();

    for (const point of response.points) {
      const payload = point.payload;

      if (
        typeof payload?.documentId !== "string" ||
        typeof payload?.filename !== "string"
      ) {
        continue;
      }

      const existing = documentCounts.get(payload.documentId);

      if (existing) {
        existing.chunks++;
      } else {
        documentCounts.set(payload.documentId, {
          filename: payload.filename,
          chunks: 1,
        });
      }
    }

    console.log("Qdrant point count:", response.points.length);
    console.log("Indexed document count:", documentCounts.size);

    for (const [documentId, details] of documentCounts) {
      console.log({
        documentId,
        filename: details.filename,
        chunks: details.chunks,
      });
    }

    console.log("\n========== COMPARISON ==========\n");

    for (const document of documents) {
      const indexed = documentCounts.get(document.id);

      console.log({
        document: document.name,
        status: document.status,
        indexedInQdrant: Boolean(indexed),
        indexedChunks: indexed?.chunks ?? 0,
      });
    }

    console.log("\nDiagnostic completed.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Diagnostic failed:", error);
  process.exitCode = 1;
});
