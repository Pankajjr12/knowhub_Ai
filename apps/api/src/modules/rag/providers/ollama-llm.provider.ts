import { Ollama } from "@langchain/ollama";
import type { LLMProvider } from "./llm.provider";

const ollama = new Ollama({
  model: process.env.OLLAMA_CHAT_MODEL || "qwen2.5:1.5b",

  baseUrl:
    process.env.OLLAMA_BASE_URL ||
    "http://localhost:11434",

  temperature: 0.1,
  numPredict: 512,
});

export const ollamaLLMProvider: LLMProvider = {
  async generateAnswer(prompt: string): Promise<string> {
    return await ollama.invoke(prompt);
  },

  async *streamAnswer(
    prompt: string
  ): AsyncGenerator<string, void, unknown> {
    const stream = await ollama.stream(prompt);

    for await (const chunk of stream) {
      if (chunk) {
        yield chunk;
      }
    }
  },
};
