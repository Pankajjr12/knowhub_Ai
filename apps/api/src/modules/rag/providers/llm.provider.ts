
export interface LLMProvider {
  generateAnswer(prompt: string): Promise<string>;

  streamAnswer(
    prompt: string
  ): AsyncGenerator<string, void, unknown>;
}
