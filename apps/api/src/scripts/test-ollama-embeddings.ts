
import dotenv from "dotenv";

dotenv.config({ path: "apps/api/.env" });

async function testEmbeddings() {
  try {
    // Import after loading environment variables.
    const { embeddings } = await import(
      "../modules/rag/rag.embeddings"
    );

    console.log("Testing Ollama embeddings...");

    const vector = await embeddings.embedQuery(
      "KnowHub AI is an intelligent knowledge base."
    );

    console.log("Embedding generated successfully!");
    console.log("Vector dimensions:", vector.length);

    if (vector.length !== 1024) {
      throw new Error(
        `Expected 1024 dimensions, received ${vector.length}`
      );
    }

    const documentVectors = await embeddings.embedDocuments([
      "React is a JavaScript library.",
      "Node.js is a JavaScript runtime.",
    ]);

    console.log(
      "Document vectors generated:",
      documentVectors.length
    );

    console.log("Ollama embedding test passed!");
  } catch (error) {
    console.error("Embedding test failed:");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  }
}

testEmbeddings();
