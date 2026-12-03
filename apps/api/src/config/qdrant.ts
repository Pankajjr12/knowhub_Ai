
import { QdrantClient } from "@qdrant/js-client-rest";

const qdrantUrl = process.env.QDRANT_URL;
const qdrantApiKey = process.env.QDRANT_API_KEY;

if (!qdrantUrl) {
  throw new Error("QDRANT_URL is missing from apps/api/.env");
}

const isLocal =
  qdrantUrl.includes("localhost") ||
  qdrantUrl.includes("127.0.0.1");

export const qdrantClient = new QdrantClient({
  url: qdrantUrl,
  ...(!isLocal && qdrantApiKey
    ? { apiKey: qdrantApiKey }
    : {}),
});
