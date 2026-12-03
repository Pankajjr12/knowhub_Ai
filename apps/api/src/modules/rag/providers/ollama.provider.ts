
import { OllamaEmbeddings } from "@langchain/ollama";
import type { EmbeddingProvider } from "./embedding.provider";

const ollamaEmbeddings = new OllamaEmbeddings({
  model:
    process.env.OLLAMA_EMBEDDING_MODEL ||
    "qwen3-embedding:0.6b",

  baseUrl:
    process.env.OLLAMA_BASE_URL ||
    "http://localhost:11434",
});

export const ollamaProvider: EmbeddingProvider = {
  embedDocuments: (texts) =>
    ollamaEmbeddings.embedDocuments(texts),

  embedQuery: (text) =>
    ollamaEmbeddings.embedQuery(text),
};
