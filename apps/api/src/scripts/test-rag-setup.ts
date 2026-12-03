
import dotenv from "dotenv";

dotenv.config({ path: "apps/api/.env" });

async function testRagSetup() {
  try {
    const [
      { embeddings },
      { initializeQdrantCollection },
    ] = await Promise.all([
      import("../modules/rag/rag.embeddings"),
      import("../modules/rag/rag.vectorstore"),
    ]);

    console.log("Testing OpenAI embeddings...");

    const vector = await embeddings.embedQuery(
      "KnowHub AI is an intelligent knowledge base."
    );

    console.log("Embedding generated successfully!");
    console.log("Vector dimensions:", vector.length);

    if (vector.length !== 1536) {
      throw new Error(
        `Expected 1536 dimensions, received ${vector.length}`
      );
    }

    console.log("\nInitializing Qdrant collection...");

    await initializeQdrantCollection();

    console.log("\nRAG setup completed successfully!");
  } catch (error) {
    console.error("\nRAG setup failed:");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  }
}

testRagSetup();
