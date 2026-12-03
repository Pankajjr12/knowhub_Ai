import dotenv from "dotenv";
import path from "node:path";

dotenv.config({
  path: path.resolve(process.cwd(), "apps/api/.env"),
});

async function main() {
  const { askQuestion } = await import("../modules/rag/rag.service");

  const workspaceId = "cmwz1jxtt0002xwtvt54aemtq";

  const testCases = [
    {
      name: "TEST 1: Direct factual question",
      question: "What is the efficiency formula?",
    },
    {
      name: "TEST 2: Multiple facts question",
      question:
        "How frequently do devices send data, what are the two energy measurements, and why is AC consumption higher than DC delivery?",
    },
    {
      name: "TEST 3: Information not in document",
      question:
        "Which programming language and database are used to build the data ingestion layer?",
    },
    {
      name: "TEST 4: Exact energy-loss causes",
      question:
        "According to the document, what are the exact reasons for energy loss when converting AC power to DC power?",
    },
  ];

  console.log("========================================");
  console.log("KNOWHUB AI - RAG EVALUATION");
  console.log("========================================");
  console.log("Qdrant URL:", process.env.QDRANT_URL);
  console.log("Collection:", process.env.QDRANT_COLLECTION);
  console.log("Embedding provider:", process.env.EMBEDDING_PROVIDER);
  console.log("Minimum retrieval score:", process.env.RAG_MIN_SCORE);

  for (const testCase of testCases) {
    console.log("\n========================================");
    console.log(testCase.name);
    console.log("========================================");
    console.log("Question:", testCase.question);

    try {
      const result = await askQuestion({
        workspaceId,
        question: testCase.question,
      });

      console.log("\nGenerated answer:");
      console.log(result.answer);

      console.log("\nRetrieved sources:");

      if (result.sources.length === 0) {
        console.log("No relevant sources retrieved.");
      } else {
        console.table(
          result.sources.map((source) => ({
            filename: source.filename,
            chunkIndex: source.chunkIndex,
            score: source.score,
          })),
        );
      }
    } catch (error) {
      console.error("Test failed:", error);
    }
  }

  console.log("\n========================================");
  console.log("RAG EVALUATION COMPLETED");
  console.log("========================================");
}

main().catch((error) => {
  console.error("RAG evaluation failed:", error);
  process.exitCode = 1;
});
