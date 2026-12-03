
import "dotenv/config";
import app from "./app";
import { initializeQdrantCollection } from "./modules/rag/rag.vectorstore";

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    // Initialize Qdrant before accepting API requests
    await initializeQdrantCollection();

    const server = app.listen(PORT, () => {
      console.log(`KnowHub AI API running at http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });

    return server;
  } catch (error) {
    console.error("Failed to initialize KnowHub AI:", error);
    process.exit(1);
  }
}

void startServer();
