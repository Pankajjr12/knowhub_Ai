
import {
    extractDocumentText,
  } from "../modules/rag/rag.extractor";

  import {
    splitDocumentIntoChunks,
  } from "../modules/rag/rag.chunking";

  async function testDocumentProcessing() {
    try {
      const filePath = process.argv[2];

      if (!filePath) {
        throw new Error(
          'Provide a document path. Example: npx tsx apps/api/src/scripts/test-document-extraction.ts "uploads/documents/example.pdf"'
        );
      }

      console.log("Extracting document text...");

      const document = await extractDocumentText(filePath);

      console.log("Extraction successful!");
      console.log("File type:", document.fileType);
      console.log("Extracted characters:", document.text.length);

      console.log("\nSplitting document into chunks...");

      const chunks = splitDocumentIntoChunks(document.text);

      console.log("Chunking successful!");
      console.log("Total chunks:", chunks.length);

      console.log("\nFirst chunk preview:");
      console.log(chunks[0].content.slice(0, 300));

      console.log("\nDocument processing test passed!");
    } catch (error) {
      console.error("\nDocument processing test failed:");

      console.error(
        error instanceof Error ? error.message : error
      );

      process.exitCode = 1;
    }
  }

  testDocumentProcessing();
