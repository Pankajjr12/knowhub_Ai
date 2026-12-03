import { processDocument } from "../modules/rag/rag.processor";
import { prisma } from "../lib/prisma";

async function main() {
  const documentId = process.argv[2];

  if (!documentId) {
    throw new Error("Please provide a document ID.");
  }

  await processDocument(documentId);

  console.log("Document reprocessing finished.");
}

main()
  .catch((error) => {
    console.error("Reprocessing failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });