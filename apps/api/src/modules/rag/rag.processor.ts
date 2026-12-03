
import { createHash } from "node:crypto";
import path from "node:path";

import { prisma } from "../../lib/prisma";
import { qdrantClient } from "../../config/qdrant";

import { embeddings } from "./rag.embeddings";
import { extractDocumentText } from "./rag.extractor";
import { splitDocumentIntoChunks } from "./rag.chunking";

const COLLECTION_NAME =
  process.env.QDRANT_COLLECTION || "knowhub_qwen3_dev";

const EXPECTED_DIMENSIONS = Number(
  process.env.EMBEDDING_DIMENSIONS || 1024
);

const EMBEDDING_BATCH_SIZE = 32;
const UPSERT_BATCH_SIZE = 100;

// Generate a stable UUID for each document chunk.
function createPointId(documentId: string, chunkIndex: number): string {
  const hash = createHash("sha256")
    .update(`${documentId}:${chunkIndex}`)
    .digest("hex");

  const hex = hash.split("");

  // UUID version 5 and RFC-compatible variant bits.
  hex[12] = "5";
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);

  const value = hex.join("");

  return [
    value.slice(0, 8),
    value.slice(8, 12),
    value.slice(12, 16),
    value.slice(16, 20),
    value.slice(20, 32),
  ].join("-");
}

async function deleteDocumentVectors(documentId: string) {
  await qdrantClient.delete(COLLECTION_NAME, {
    filter: {
      must: [
        {
          key: "documentId",
          match: { value: documentId },
        },
      ],
    },
    wait: true,
  });
}

export async function processDocument(
  documentId: string
): Promise<void> {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });

  if (!document) {
    throw new Error(`Document not found: ${documentId}`);
  }

  await prisma.document.update({
    where: { id: documentId },
    data: {
      status: "PROCESSING",
      errorMessage: null,
    },
  });

  try {
    console.log(`Processing document: ${document.originalName}`);

    // 1. Extract document text.
    const filePath = path.resolve(document.storagePath);
    const extracted = await extractDocumentText(filePath);

    console.log(`Extracted ${extracted.text.length} characters.`);

    // 2. Split text into chunks.
    const chunks = splitDocumentIntoChunks(extracted.text);

    if (chunks.length === 0) {
      throw new Error("No document chunks were generated.");
    }

    console.log(`Generated ${chunks.length} chunks.`);

    // 3. Generate embeddings in batches.
    const vectors: number[][] = [];

    for (
      let i = 0;
      i < chunks.length;
      i += EMBEDDING_BATCH_SIZE
    ) {
      const batch = chunks.slice(
        i,
        i + EMBEDDING_BATCH_SIZE
      );

      const batchVectors = await embeddings.embedDocuments(
        batch.map((chunk) => chunk.content)
      );

      if (batchVectors.length !== batch.length) {
        throw new Error("Embedding count does not match chunk count.");
      }

      for (const vector of batchVectors) {
        if (vector.length !== EXPECTED_DIMENSIONS) {
          throw new Error(
            `Invalid embedding dimensions. Expected ${EXPECTED_DIMENSIONS}, received ${vector.length}.`
          );
        }
      }

      vectors.push(...batchVectors);

      console.log(
        `Generated embeddings: ${vectors.length}/${chunks.length}`
      );
    }

    // 4. Remove old vectors before inserting the latest version.
    await deleteDocumentVectors(documentId);

    // 5. Save vectors and metadata to Qdrant.
    for (
      let i = 0;
      i < chunks.length;
      i += UPSERT_BATCH_SIZE
    ) {
      const batchChunks = chunks.slice(
        i,
        i + UPSERT_BATCH_SIZE
      );

      const points = batchChunks.map((chunk, batchIndex) => {
        const index = i + batchIndex;

        return {
          id: createPointId(documentId, chunk.chunkIndex),
          vector: vectors[index],
          payload: {
            documentId: document.id,
            workspaceId: document.workspaceId,
            chunkIndex: chunk.chunkIndex,
            content: chunk.content,
            filename: document.originalName,
            fileType: extracted.fileType,
          },
        };
      });

      await qdrantClient.upsert(COLLECTION_NAME, {
        points,
        wait: true,
      });

      console.log(
        `Stored vectors: ${Math.min(i + points.length, chunks.length)}/${chunks.length}`
      );
    }

    // 6. Mark document as completed.
    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: "COMPLETED",
        errorMessage: null,
      },
    });

    console.log(
      `Document processing completed: ${document.originalName}`
    );
  } catch (error) {
    console.error("Document processing failed:");

    if (error instanceof Error) {
      console.error("Message:", error.message);
      console.error("Stack:", error.stack);

      const qdrantError = error as Error & {
        status?: number;
        data?: unknown;
        response?: {
          status?: number;
          data?: unknown;
        };
      };

      console.error("HTTP Status:", qdrantError.status);
      console.error("Error Data:", qdrantError.data);
      console.error("Response:", qdrantError.response);
    } else {
      console.error(error);
    }

    // Remove any partially stored vectors.
    try {
      await deleteDocumentVectors(documentId);
    } catch (cleanupError) {
      console.error("Failed to clean up Qdrant vectors:", cleanupError);
    }

    const errorMessage =
      error instanceof Error
        ? error.message
        : "Unknown document processing error";

    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: "FAILED",
        errorMessage: errorMessage.slice(0, 5000),
      },
    });

    throw error;
  }
}
