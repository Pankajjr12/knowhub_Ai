
import type { EmbeddingProvider } from "./providers/embedding.provider";
import { ollamaProvider } from "./providers/ollama.provider";

const providerName =
  process.env.EMBEDDING_PROVIDER || "ollama";

function createEmbeddingProvider(): EmbeddingProvider {
  switch (providerName.toLowerCase()) {
    case "ollama":
      console.log("Using Ollama embeddings");
      return ollamaProvider;

    case "cloud":
      throw new Error(
        "Cloud embedding provider has not been configured yet."
      );

    default:
      throw new Error(
        `Unsupported EMBEDDING_PROVIDER: ${providerName}`
      );
  }
}

export const embeddings = createEmbeddingProvider();
