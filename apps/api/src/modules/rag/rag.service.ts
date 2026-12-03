
import { retrieveRelevantChunks } from "./rag.retriever";
import { buildRAGPrompt } from "./rag.prompt";
import { llm } from "./rag.llm";

export interface AskQuestionInput {
  workspaceId: string;
  question: string;
}

export interface AskQuestionResult {
  answer: string;
  sources: {
    documentId: string;
    filename: string;
    chunkIndex: number;
    score: number;
    content: string;
  }[];
}

const NO_INFORMATION_ANSWER =
  "I could not find this information in the uploaded documents.";

const CHAT_MIN_RELEVANCE_SCORE = Number(
  process.env.RAG_CHAT_MIN_SCORE || 0.5
);

function getSources(
  answer: string,
  chunks: Awaited<ReturnType<typeof retrieveRelevantChunks>>
): AskQuestionResult["sources"] {
  if (answer.trim() === NO_INFORMATION_ANSWER) {
    return [];
  }

  return chunks.map((chunk) => ({
    documentId: chunk.documentId,
    filename: chunk.filename,
    chunkIndex: chunk.chunkIndex,
    score: chunk.score,
    content: chunk.content,
  }));
}

async function retrieveChatChunks(
  workspaceId: string,
  question: string
) {
  return retrieveRelevantChunks(
    workspaceId,
    question,
    5,
    undefined,
    CHAT_MIN_RELEVANCE_SCORE
  );
}

export async function askQuestion(
  input: AskQuestionInput
): Promise<AskQuestionResult> {
  const { workspaceId, question } = input;

  if (!workspaceId?.trim()) {
    throw new Error("Workspace ID is required.");
  }

  if (!question?.trim()) {
    throw new Error("Question is required.");
  }

  const chunks = await retrieveChatChunks(
    workspaceId,
    question.trim()
  );

  if (chunks.length === 0) {
    return {
      answer: NO_INFORMATION_ANSWER,
      sources: [],
    };
  }

  const prompt = buildRAGPrompt(question.trim(), chunks);
  const answer = await llm.generateAnswer(prompt);

  return {
    answer,
    sources: getSources(answer, chunks),
  };
}

export async function streamQuestion(
  input: AskQuestionInput,
  onToken: (token: string) => void
): Promise<AskQuestionResult> {
  const { workspaceId, question } = input;

  if (!workspaceId?.trim()) {
    throw new Error("Workspace ID is required.");
  }

  if (!question?.trim()) {
    throw new Error("Question is required.");
  }

  const chunks = await retrieveChatChunks(
    workspaceId,
    question.trim()
  );

  if (chunks.length === 0) {
    onToken(NO_INFORMATION_ANSWER);

    return {
      answer: NO_INFORMATION_ANSWER,
      sources: [],
    };
  }

  const prompt = buildRAGPrompt(question.trim(), chunks);

  let answer = "";

  for await (const token of llm.streamAnswer(prompt)) {
    answer += token;
    onToken(token);
  }

  return {
    answer,
    sources: getSources(answer, chunks),
  };
}
