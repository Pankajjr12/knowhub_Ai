
import dotenv from "dotenv";

dotenv.config({ path: "apps/api/.env" });

async function testQdrantConnection() {
  try {
    // Import after loading the API environment variables.
    const { qdrantClient } = await import("../config/qdrant");

    const result = await qdrantClient.getCollections();

    console.log("Qdrant connected successfully!");
    console.log("Available collections:");

    if (result.collections.length === 0) {
      console.log("No collections found yet.");
    } else {
      result.collections.forEach((collection) => {
        console.log(`- ${collection.name}`);
      });
    }
  } catch (error) {
    console.error("Qdrant connection failed:");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  }
}

testQdrantConnection();
