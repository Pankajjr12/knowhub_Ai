
import { api } from "../../services/api";

export interface SearchResult {
  documentId: string;
  chunkIndex: number;
  content: string;
  filename: string;
  score: number;
}

export interface SearchResponse {
  query: string;
  totalResults: number;
  results: SearchResult[];
}

interface SearchApiResponse {
  success: boolean;
  message: string;
  data: SearchResponse;
}

export const searchService = {
  async search(
    workspaceId: string,
    documentId: string,
    query: string,
    topK = 5
  ): Promise<SearchResponse> {
    const response = await api.post<SearchApiResponse>(
      "/search",
      {
        workspaceId,
        documentId,
        query,
        topK,
      }
    );

    return response.data.data;
  },
};
