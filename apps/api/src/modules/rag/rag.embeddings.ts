import type { EmbeddingProvider } from "./providers/embedding.provider";
import { ollamaProvider } from "./providers/ollama.provider";
import { cloudflareProvider } from "./providers/cloudflare.provider";

const providerName =
  process.env.EMBEDDING_PROVIDER || "ollama";

function createEmbeddingProvider(): EmbeddingProvider {
  switch (providerName.toLowerCase()) {
    case "ollama":
      console.log("Using Ollama embeddings");
      return ollamaProvider;

    case "cloudflare":
      console.log("Using Cloudflare Workers AI embeddings");
      return cloudflareProvider;

    default:
      throw new Error(
        `Unsupported EMBEDDING_PROVIDER: ${providerName}`
      );
  }
}

export const embeddings = createEmbeddingProvider();
