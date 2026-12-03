import { llm } from "../rag.llm";

async function testLLM() {
  try {
    console.log("Testing Ollama LLM...");

    const answer = await llm.generateAnswer(
      "Explain what a knowledge base is in simple words."
    );

    console.log("\nGenerated answer:\n");
    console.log(answer);

    console.log("\nLLM test successful!");
  } catch (error) {
    console.error("\nLLM test failed:", error);
  }
}

testLLM();