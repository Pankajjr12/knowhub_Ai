
import { qdrantClient } from "../../config/qdrant";

const COLLECTION_NAME =
  process.env.QDRANT_COLLECTION || "knowhub_qwen3_dev";

const VECTOR_SIZE = Number(
  process.env.EMBEDDING_DIMENSIONS || 1024
);

async function ensurePayloadIndexes() {
  console.log("Creating Qdrant payload indexes...");

  await qdrantClient.createPayloadIndex(
    COLLECTION_NAME,
    {
      field_name: "documentId",
      field_schema: "keyword",
    }
  );

  await qdrantClient.createPayloadIndex(
    COLLECTION_NAME,
    {
      field_name: "workspaceId",
      field_schema: "keyword",
    }
  );

  console.log("Qdrant payload indexes verified.");
}

export async function initializeQdrantCollection() {
  if (!Number.isInteger(VECTOR_SIZE) || VECTOR_SIZE <= 0) {
    throw new Error(
      "EMBEDDING_DIMENSIONS must be a positive integer"
    );
  }

  const result = await qdrantClient.getCollections();

  const exists = result.collections.some(
    (collection) => collection.name === COLLECTION_NAME
  );

  if (exists) {
    const details = await qdrantClient.getCollection(
      COLLECTION_NAME
    );

    const vectors = details.config.params.vectors;

    if (
      typeof vectors === "object" &&
      vectors !== null &&
      "size" in vectors &&
      vectors.size !== VECTOR_SIZE
    ) {
      throw new Error(
        `Collection "${COLLECTION_NAME}" has an incompatible vector size. ` +
        `Expected ${VECTOR_SIZE}. Use a new collection name.`
      );
    }

    console.log(
      `Qdrant collection "${COLLECTION_NAME}" already exists.`
    );
  } else {
    await qdrantClient.createCollection(COLLECTION_NAME, {
      vectors: {
        size: VECTOR_SIZE,
        distance: "Cosine",
      },
    });

    console.log(
      `Qdrant collection "${COLLECTION_NAME}" created with ${VECTOR_SIZE} dimensions.`
    );
  }

  await ensurePayloadIndexes();
}
