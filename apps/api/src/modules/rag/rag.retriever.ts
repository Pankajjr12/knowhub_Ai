
import { qdrantClient } from "../../config/qdrant";
import { embeddings } from "./rag.embeddings";

const COLLECTION_NAME =
  process.env.QDRANT_COLLECTION || "knowhub_qwen3_dev";

const EXPECTED_DIMENSIONS = Number(
  process.env.EMBEDDING_DIMENSIONS || 1024
);

const DEFAULT_TOP_K = 5;

const DEFAULT_MIN_RELEVANCE_SCORE = Number(
  process.env.RAG_MIN_SCORE || 0.35
);

const MAX_CANDIDATES = 100;

export interface RetrievedChunk {
  documentId: string;
  chunkIndex: number;
  content: string;
  filename: string;
  score: number;
}

export async function retrieveRelevantChunks(
  workspaceId: string,
  question: string,
  topK = DEFAULT_TOP_K,
  documentId?: string,
  minScore = DEFAULT_MIN_RELEVANCE_SCORE
): Promise<RetrievedChunk[]> {
  if (!workspaceId?.trim()) {
    throw new Error("Workspace ID is required.");
  }

  const trimmedQuestion = question?.trim();

  if (!trimmedQuestion) {
    throw new Error("Question is required.");
  }

  if (!Number.isInteger(topK) || topK < 1 || topK > 20) {
    throw new Error("topK must be between 1 and 20.");
  }

  if (
    !Number.isFinite(minScore) ||
    minScore < 0 ||
    minScore > 1
  ) {
    throw new Error("Minimum relevance score must be between 0 and 1.");
  }

  if (documentId !== undefined && !documentId.trim()) {
    throw new Error("Document ID cannot be empty.");
  }

  const queryVector = await embeddings.embedQuery(trimmedQuestion);

  if (queryVector.length !== EXPECTED_DIMENSIONS) {
    throw new Error(
      `Invalid embedding dimensions. Expected ${EXPECTED_DIMENSIONS}, received ${queryVector.length}.`
    );
  }

  const mustFilters: Array<{
    key: string;
    match: { value: string };
  }> = [
    {
      key: "workspaceId",
      match: { value: workspaceId },
    },
  ];

  if (documentId) {
    mustFilters.push({
      key: "documentId",
      match: { value: documentId },
    });
  }

  const candidateLimit = Math.min(
    Math.max(topK * 10, 30),
    MAX_CANDIDATES
  );

  const response = await qdrantClient.query(
    COLLECTION_NAME,
    {
      query: queryVector,
      limit: candidateLimit,
      filter: {
        must: mustFilters,
      },
      with_payload: true,
    }
  );

  const uniqueChunks = new Map<string, RetrievedChunk>();

  for (const result of response.points) {
    const payload = result.payload;

    if (!payload || !Number.isFinite(result.score)) {
      continue;
    }

    const resultDocumentId = payload.documentId;
    const chunkIndex = payload.chunkIndex;
    const content = payload.content;
    const filename = payload.filename;

    if (
      typeof resultDocumentId !== "string" ||
      !resultDocumentId.trim() ||
      typeof chunkIndex !== "number" ||
      !Number.isInteger(chunkIndex) ||
      typeof content !== "string" ||
      !content.trim() ||
      typeof filename !== "string" ||
      !filename.trim()
    ) {
      continue;
    }

    if (documentId && resultDocumentId !== documentId) {
      continue;
    }

    if (payload.workspaceId !== workspaceId) {
      continue;
    }

    if (result.score < minScore) {
      continue;
    }

    const chunk: RetrievedChunk = {
      documentId: resultDocumentId,
      chunkIndex,
      content: content.trim(),
      filename: filename.trim(),
      score: result.score,
    };

    const key = `${resultDocumentId}:${chunkIndex}`;
    const existing = uniqueChunks.get(key);

    if (!existing || chunk.score > existing.score) {
      uniqueChunks.set(key, chunk);
    }
  }

  const finalResults = Array.from(uniqueChunks.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  console.log("Semantic Search:", {
    workspaceId,
    documentId: documentId || "ALL WORKSPACE DOCUMENTS",
    query: trimmedQuestion,
    candidates: response.points.length,
    uniqueChunks: uniqueChunks.size,
    relevantResults: finalResults.length,
    minimumScore: minScore,
  });

  return finalResults;
}
