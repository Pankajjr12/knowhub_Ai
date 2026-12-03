
import dotenv from "dotenv";

dotenv.config({ path: "apps/api/.env" });

async function testCollection() {
  try {
    const { initializeQdrantCollection } = await import(
      "../modules/rag/rag.vectorstore"
    );

    const { qdrantClient } = await import("../config/qdrant");

    console.log("Initializing Qdrant collection...");

    await initializeQdrantCollection();

    const collectionName =
      process.env.QDRANT_COLLECTION || "knowhub_qwen3_dev";

    const details = await qdrantClient.getCollection(collectionName);

    console.log("\nCollection verified successfully!");
    console.log("Collection:", collectionName);
    console.log(
      "Vector configuration:",
      JSON.stringify(details.config.params.vectors, null, 2)
    );
  } catch (error) {
    console.error("\nQdrant collection test failed:");

    console.error(
      error instanceof Error ? error.message : error
    );

    process.exitCode = 1;
  }
}

testCollection();
