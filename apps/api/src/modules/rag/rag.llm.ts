import type { LLMProvider } from "./providers/llm.provider";
import { ollamaLLMProvider } from "./providers/ollama-llm.provider";

const providerName = process.env.LLM_PROVIDER || "ollama";

function createLLMProvider(): LLMProvider {
  switch (providerName.toLowerCase()) {
    case "ollama":
      console.log("Using Ollama LLM");
      return ollamaLLMProvider;

    case "cloud":
      throw new Error(
        "Cloud LLM provider has not been configured yet."
      );

    default:
      throw new Error(
        `Unsupported LLM_PROVIDER: ${providerName}`
      );
  }
}

export const llm = createLLMProvider();