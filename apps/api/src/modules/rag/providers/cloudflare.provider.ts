import type { EmbeddingProvider } from "./embedding.provider";

const MODEL =
  process.env.CLOUDFLARE_EMBEDDING_MODEL ||
  "@cf/baai/bge-large-en-v1.5";

function getConfig() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    throw new Error(
      "CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN is missing"
    );
  }

  return {
    accountId,
    apiToken,
  };
}

async function embedBatch(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];

  const { accountId, apiToken } = getConfig();

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: texts }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Cloudflare AI error (${response.status}): ${await response.text()}`
    );
  }

  const result = await response.json() as {
    success?: boolean;
    errors?: Array<{ message?: string }>;
    result?: {
      data?: number[][];
    };
  };

  if (!result.success || !result.result?.data) {
    throw new Error(
      result.errors?.map((error) => error.message).join(", ") ||
      "Cloudflare returned invalid embeddings"
    );
  }

  const vectors = result.result.data;

  if (
    vectors.length !== texts.length ||
    vectors.some((vector) => vector.length !== 1024)
  ) {
    throw new Error("Cloudflare returned unexpected embedding dimensions");
  }

  return vectors;
}

export const cloudflareProvider: EmbeddingProvider = {
  async embedDocuments(texts: string[]): Promise<number[][]> {
    const allVectors: number[][] = [];

    for (let i = 0; i < texts.length; i += 50) {
      const batch = texts.slice(i, i + 50);
      const vectors = await embedBatch(batch);
      allVectors.push(...vectors);
    }

    return allVectors;
  },

  async embedQuery(text: string): Promise<number[]> {
    const vectors = await embedBatch([text]);
    return vectors[0];
  },
};
